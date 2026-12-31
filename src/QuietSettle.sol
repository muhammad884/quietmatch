// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {FHE, ebool, euint8, euint32, euint64, externalEbool, externalEuint32} from "@fhevm/solidity/lib/FHE.sol";
import {ZamaBscConfig} from "@fhevm/solidity/config/ZamaConfig.sol";

interface IConfidentialToken {
    function confidentialTransfer(address to, euint64 amount) external returns (euint64);
    function confidentialTransferFrom(address from, address to, euint64 amount) external returns (euint64);
}

/// @title QuietSettle
/// @notice Matching with confidential escrow and settlement for groups of five.
/// Everyone escrows both tokens (one of them an encrypted zero), so the side stays hidden.
/// All ten pairs are settled the same way, so a match is not visible on chain.
contract QuietSettle is ZamaBscConfig {
    uint256 private constant SIZE = 5;
    uint8 private constant ALL = 31;
    uint8 private constant PAIRS = 10;
    /// @dev Limits how long one missing member can keep others' escrow waiting.
    uint256 public constant MAX_DURATION = 7 days;

    struct Group {
        address[5] members;
        uint64 deadline;
        uint8 submittedMask;
        uint8 withdrawnMask;
        uint8 settledPairs;
    }

    struct Trader {
        ebool[5] picks;
        ebool isBuy;
        euint32 price;
        euint32 amount;
        ebool funded;
        euint64 base;
        euint64 quote;
    }

    struct Trade {
        ebool matched;
        euint32 fill;
        euint64 price;
    }

    IConfidentialToken public immutable baseToken;
    IConfidentialToken public immutable quoteToken;

    uint256 public groupCount;
    mapping(uint256 => Group) internal _groups;
    mapping(uint256 => mapping(uint256 => Trader)) internal _traders;
    mapping(uint256 => mapping(uint256 => mapping(uint256 => Trade))) internal _trades;

    event GroupCreated(uint256 indexed groupId, address indexed creator, address[5] members, uint64 deadline);
    event Submitted(uint256 indexed groupId, address indexed member);
    event PairSettled(uint256 indexed groupId, uint256 a, uint256 b);
    event Withdrawn(uint256 indexed groupId, address indexed member);

    error BadMembers();
    error DeadlineNotInFuture();
    error DeadlineTooFar();
    error UnknownGroup();
    error NotMember();
    error DeadlinePassed();
    error AlreadySubmitted();
    error NotReady();
    error NothingToSettle();
    error NotSettled();
    error NothingToWithdraw();

    constructor(IConfidentialToken base_, IConfidentialToken quote_) {
        baseToken = base_;
        quoteToken = quote_;
    }

    function createGroup(address[5] calldata members, uint64 deadline) external returns (uint256 id) {
        if (deadline <= block.timestamp) revert DeadlineNotInFuture();
        if (deadline > block.timestamp + MAX_DURATION) revert DeadlineTooFar();
        for (uint256 i = 0; i < SIZE; i++) {
            if (members[i] == address(0)) revert BadMembers();
            for (uint256 j = i + 1; j < SIZE; j++) {
                if (members[i] == members[j]) revert BadMembers();
            }
        }
        id = ++groupCount;
        _groups[id].members = members;
        _groups[id].deadline = deadline;
        emit GroupCreated(id, msg.sender, members, deadline);
    }

    /// @notice The caller must first call setOperator for this contract on both tokens.
    function submit(
        uint256 id,
        externalEbool[4] calldata choices,
        externalEbool isBuy,
        externalEuint32 price,
        externalEuint32 amount,
        bytes calldata proof
    ) external {
        (Trader storage t, uint256 me) = _register(id);
        _storePicks(t, me, choices, proof);
        t.isBuy = FHE.fromExternal(isBuy, proof);
        t.price = FHE.fromExternal(price, proof);
        t.amount = FHE.fromExternal(amount, proof);
        FHE.allowThis(t.isBuy);
        FHE.allowThis(t.price);
        FHE.allowThis(t.amount);
        _escrow(t);
        emit Submitted(id, msg.sender);
    }

    function _register(uint256 id) private returns (Trader storage t, uint256 me) {
        Group storage g = _group(id);
        me = _indexOf(g, msg.sender);
        if (block.timestamp >= g.deadline) revert DeadlinePassed();
        uint8 bit = uint8(1 << me);
        if (g.submittedMask & bit != 0) revert AlreadySubmitted();
        g.submittedMask |= bit;
        t = _traders[id][me];
    }

    /// @notice Settles the next `count` pairs. Anyone may call after all submit or after the deadline.
    function settle(uint256 id, uint8 count) external {
        Group storage g = _group(id);
        if (g.submittedMask != ALL && block.timestamp < g.deadline) revert NotReady();
        uint8 done = g.settledPairs;
        if (done == PAIRS || count == 0) revert NothingToSettle();
        uint256 end = uint256(done) + count;
        if (end > PAIRS) end = PAIRS;
        g.settledPairs = uint8(end);

        uint256 index;
        for (uint256 a = 0; a < SIZE; a++) {
            for (uint256 b = a + 1; b < SIZE; b++) {
                if (index >= done && index < end) _settlePair(g, id, a, b);
                index++;
            }
        }
    }

    /// @notice Returns what is left in escrow plus what was bought or earned. Once per member.
    function withdraw(uint256 id) external {
        Group storage g = _group(id);
        uint256 me = _indexOf(g, msg.sender);
        if (g.settledPairs != PAIRS) revert NotSettled();
        uint8 bit = uint8(1 << me);
        if (g.submittedMask & bit == 0 || g.withdrawnMask & bit != 0) revert NothingToWithdraw();
        g.withdrawnMask |= bit;

        Trader storage t = _traders[id][me];
        FHE.allowTransient(t.base, address(baseToken));
        baseToken.confidentialTransfer(msg.sender, t.base);
        FHE.allowTransient(t.quote, address(quoteToken));
        quoteToken.confidentialTransfer(msg.sender, t.quote);
        emit Withdrawn(id, msg.sender);
    }

    /// @notice Handles that only the two members of the pair can decrypt.
    function getTrade(uint256 id, uint256 a, uint256 b) external view returns (Trade memory) {
        return _trades[id][a][b];
    }

    function getGroup(uint256 id) external view returns (Group memory) {
        return _group(id);
    }

    function _storePicks(Trader storage t, uint256 me, externalEbool[4] calldata choices, bytes calldata proof)
        private
    {
        ebool[4] memory picked;
        euint8 total = FHE.asEuint8(0);
        for (uint256 i = 0; i < 4; i++) {
            picked[i] = FHE.fromExternal(choices[i], proof);
            total = FHE.add(total, FHE.asEuint8(picked[i]));
        }
        ebool valid = FHE.le(total, 1);
        for (uint256 i = 0; i < 4; i++) {
            ebool stored = FHE.and(picked[i], valid);
            FHE.allowThis(stored);
            t.picks[i < me ? i : i + 1] = stored;
        }
    }

    /// @dev A seller owes `amount` base; a buyer owes `price * amount` quote.
    function _escrow(Trader storage t) private {
        euint64 zero = FHE.asEuint64(0);
        euint64 amount = FHE.asEuint64(t.amount);
        euint64 baseDue = FHE.select(t.isBuy, zero, amount);
        euint64 quoteDue = FHE.select(t.isBuy, FHE.mul(FHE.asEuint64(t.price), amount), zero);

        FHE.allowTransient(baseDue, address(baseToken));
        t.base = baseToken.confidentialTransferFrom(msg.sender, address(this), baseDue);
        FHE.allowTransient(quoteDue, address(quoteToken));
        t.quote = quoteToken.confidentialTransferFrom(msg.sender, address(this), quoteDue);

        t.funded = FHE.and(FHE.eq(t.base, baseDue), FHE.eq(t.quote, quoteDue));
        FHE.allowThis(t.funded);
        _keep(t.base);
        _keep(t.quote);
    }

    function _settlePair(Group storage g, uint256 id, uint256 a, uint256 b) private {
        uint8 pair = uint8((1 << a) | (1 << b));
        emit PairSettled(id, a, b);
        // Who submitted is public, so skipping a missing pair reveals nothing new.
        if (g.submittedMask & pair != pair) return;

        Trader storage x = _traders[id][a];
        Trader storage y = _traders[id][b];
        ebool ok = _isMatch(x, y, a, b);

        euint32 fill = FHE.select(ok, FHE.min(x.amount, y.amount), FHE.asEuint32(0));
        // Midpoint of the two limits. It lies between them whenever the pair matches.
        euint64 price = FHE.shr(FHE.add(FHE.asEuint64(x.price), FHE.asEuint64(y.price)), 1);
        _move(x, y, FHE.asEuint64(fill), FHE.mul(price, FHE.asEuint64(fill)));

        price = FHE.select(ok, price, FHE.asEuint64(0));
        Trade memory result = Trade(ok, fill, price);
        _trades[id][a][b] = result;
        _share(result, g.members[a]);
        _share(result, g.members[b]);
        FHE.allowThis(result.matched);
        FHE.allowThis(result.fill);
        FHE.allowThis(result.price);
    }

    function _isMatch(Trader storage x, Trader storage y, uint256 a, uint256 b) private returns (ebool) {
        ebool mutualPick = FHE.and(x.picks[b], y.picks[a]);
        ebool opposite = FHE.xor(x.isBuy, y.isBuy);
        euint32 bid = FHE.select(x.isBuy, x.price, y.price);
        euint32 ask = FHE.select(x.isBuy, y.price, x.price);
        ebool terms = FHE.and(opposite, FHE.le(ask, bid));
        return FHE.and(FHE.and(mutualPick, terms), FHE.and(x.funded, y.funded));
    }

    /// @dev `fill` and `cost` are zero unless the pair matched, so unmatched balances keep their value.
    function _move(Trader storage x, Trader storage y, euint64 fill, euint64 cost) private {
        ebool xBuys = x.isBuy;
        x.base = FHE.select(xBuys, FHE.add(x.base, fill), FHE.sub(x.base, fill));
        y.base = FHE.select(xBuys, FHE.sub(y.base, fill), FHE.add(y.base, fill));
        x.quote = FHE.select(xBuys, FHE.sub(x.quote, cost), FHE.add(x.quote, cost));
        y.quote = FHE.select(xBuys, FHE.add(y.quote, cost), FHE.sub(y.quote, cost));
        _keep(x.base);
        _keep(y.base);
        _keep(x.quote);
        _keep(y.quote);
    }

    function _keep(euint64 value) private {
        FHE.allowThis(value);
    }

    function _share(Trade memory result, address account) private {
        FHE.allow(result.matched, account);
        FHE.allow(result.fill, account);
        FHE.allow(result.price, account);
    }

    function _group(uint256 id) private view returns (Group storage g) {
        g = _groups[id];
        if (g.deadline == 0) revert UnknownGroup();
    }

    function _indexOf(Group storage g, address account) private view returns (uint256) {
        for (uint256 i = 0; i < SIZE; i++) {
            if (g.members[i] == account) return i;
        }
        revert NotMember();
    }
}
