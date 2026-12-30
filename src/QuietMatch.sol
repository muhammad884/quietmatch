// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {FHE, ebool, euint8, euint32, externalEbool, externalEuint32} from "@fhevm/solidity/lib/FHE.sol";
import {ZamaBscConfig} from "@fhevm/solidity/config/ZamaConfig.sol";

/// @title QuietMatch
/// @notice Confidential OTC interest matching for groups of five wallets.
/// A pair matches only if they picked each other, take opposite sides, and the
/// buyer's maximum price is at least the seller's minimum price.
/// @dev No branch or revert ever depends on an encrypted value.
contract QuietMatch is ZamaBscConfig {
    uint256 private constant SIZE = 5;
    uint8 private constant ALL_SUBMITTED = 31; // binary 11111
    uint256 private constant MAX_ASSET_LENGTH = 32; // bytes

    struct Group {
        address[5] members;
        uint64 deadline;
        uint8 submittedMask; // public: bit i set when member i has submitted
        bool computed;
        string asset; // public label, e.g. "BTC/USDT"
    }

    uint256 public groupCount;
    mapping(uint256 => Group) internal _groups;
    // Submitted terms: only this contract is allowed.
    mapping(uint256 => mapping(uint256 => mapping(uint256 => ebool))) internal _choices;
    mapping(uint256 => mapping(uint256 => ebool)) internal _isBuy;
    mapping(uint256 => mapping(uint256 => euint32)) internal _prices;
    // groupId => lower index => higher index. Allowed to the pair only.
    mapping(uint256 => mapping(uint256 => mapping(uint256 => ebool))) internal _matches;

    event GroupCreated(
        uint256 indexed groupId, address indexed creator, address[5] members, uint64 deadline, string asset
    );
    event Submitted(uint256 indexed groupId, address indexed member);
    event MatchesComputed(uint256 indexed groupId);

    error ZeroMember();
    error DuplicateMember();
    error DeadlineNotInFuture();
    error BadAsset();
    error UnknownGroup();
    error NotMember();
    error SamePair();
    error DeadlinePassed();
    error AlreadySubmitted();
    error AlreadyComputed();
    error NotReady();
    error NotComputed();

    function createGroup(address[5] calldata members, uint64 deadline, string calldata asset)
        external
        returns (uint256 groupId)
    {
        if (deadline <= block.timestamp) revert DeadlineNotInFuture();
        uint256 length = bytes(asset).length;
        if (length == 0 || length > MAX_ASSET_LENGTH) revert BadAsset();
        for (uint256 i = 0; i < SIZE; i++) {
            if (members[i] == address(0)) revert ZeroMember();
            for (uint256 j = i + 1; j < SIZE; j++) {
                if (members[i] == members[j]) revert DuplicateMember();
            }
        }

        groupId = ++groupCount;
        _groups[groupId].members = members;
        _groups[groupId].deadline = deadline;
        _groups[groupId].asset = asset;

        emit GroupCreated(groupId, msg.sender, members, deadline, asset);
    }

    /// @param choices One encrypted boolean per other member, in member order, skipping the sender.
    /// @param isBuy Encrypted side: true to buy, false to sell.
    /// @param price Encrypted limit in whole quote units: maximum if buying, minimum if selling.
    /// @param inputProof One proof covering all six encrypted inputs.
    function submit(
        uint256 groupId,
        externalEbool[4] calldata choices,
        externalEbool isBuy,
        externalEuint32 price,
        bytes calldata inputProof
    ) external {
        Group storage group = _group(groupId);
        uint256 me = _indexOf(group, msg.sender);
        if (block.timestamp >= group.deadline) revert DeadlinePassed();
        uint8 bit = uint8(1 << me);
        if (group.submittedMask & bit != 0) revert AlreadySubmitted();
        group.submittedMask |= bit;

        _storeChoices(groupId, me, choices, inputProof);
        _storeTerms(groupId, me, isBuy, price, inputProof);

        emit Submitted(groupId, msg.sender);
    }

    /// @notice Callable by anyone, once, after all five submit or after the deadline.
    function computeMatches(uint256 groupId) external {
        Group storage group = _group(groupId);
        if (group.computed) revert AlreadyComputed();
        if (group.submittedMask != ALL_SUBMITTED && block.timestamp < group.deadline) revert NotReady();
        group.computed = true;

        for (uint256 a = 0; a < SIZE; a++) {
            for (uint256 b = a + 1; b < SIZE; b++) {
                _computePair(group, groupId, a, b);
            }
        }

        emit MatchesComputed(groupId);
    }

    /// @notice Returns the encrypted handle. Only the two members of the pair can decrypt it.
    function getMatch(uint256 groupId, address a, address b) external view returns (ebool) {
        Group storage group = _group(groupId);
        uint256 i = _indexOf(group, a);
        uint256 j = _indexOf(group, b);
        if (i == j) revert SamePair();
        if (!group.computed) revert NotComputed();
        return i < j ? _matches[groupId][i][j] : _matches[groupId][j][i];
    }

    function getGroup(uint256 groupId)
        external
        view
        returns (address[5] memory members, uint64 deadline, uint8 submittedCount, bool computed)
    {
        Group storage group = _group(groupId);
        for (uint256 i = 0; i < SIZE; i++) {
            if (group.submittedMask & uint8(1 << i) != 0) submittedCount++;
        }
        return (group.members, group.deadline, submittedCount, group.computed);
    }

    function getAsset(uint256 groupId) external view returns (string memory) {
        return _group(groupId).asset;
    }

    function hasSubmitted(uint256 groupId, address member) external view returns (bool) {
        Group storage group = _group(groupId);
        return group.submittedMask & uint8(1 << _indexOf(group, member)) != 0;
    }

    function _storeChoices(uint256 groupId, uint256 me, externalEbool[4] calldata choices, bytes calldata inputProof)
        private
    {
        ebool[4] memory picked;
        euint8 count = FHE.asEuint8(0);
        for (uint256 i = 0; i < 4; i++) {
            picked[i] = FHE.fromExternal(choices[i], inputProof);
            count = FHE.add(count, FHE.asEuint8(picked[i]));
        }

        // Two or more YES turns every choice into an encrypted false, without revealing it.
        ebool valid = FHE.le(count, 1);
        for (uint256 i = 0; i < 4; i++) {
            uint256 other = i < me ? i : i + 1;
            ebool stored = FHE.and(picked[i], valid);
            FHE.allowThis(stored);
            _choices[groupId][me][other] = stored;
        }
    }

    function _storeTerms(
        uint256 groupId,
        uint256 me,
        externalEbool isBuy,
        externalEuint32 price,
        bytes calldata inputProof
    ) private {
        ebool side = FHE.fromExternal(isBuy, inputProof);
        euint32 limit = FHE.fromExternal(price, inputProof);
        FHE.allowThis(side);
        FHE.allowThis(limit);
        _isBuy[groupId][me] = side;
        _prices[groupId][me] = limit;
    }

    function _computePair(Group storage group, uint256 groupId, uint256 a, uint256 b) private {
        uint8 pair = uint8((1 << a) | (1 << b));
        ebool result;
        if (group.submittedMask & pair == pair) {
            ebool mutualPick = FHE.and(_choices[groupId][a][b], _choices[groupId][b][a]);
            result = FHE.and(mutualPick, _compatible(groupId, a, b));
        } else {
            // Encrypted false. The random operand gives every pair its own handle: two pairs computed
            // from identical constants would share one handle, and therefore one permission list.
            result = FHE.and(FHE.randEbool(), FHE.asEbool(false));
        }
        FHE.allowThis(result);
        FHE.allow(result, group.members[a]);
        FHE.allow(result, group.members[b]);
        _matches[groupId][a][b] = result;
    }

    /// @dev Opposite sides, and the seller's minimum does not exceed the buyer's maximum.
    function _compatible(uint256 groupId, uint256 a, uint256 b) private returns (ebool) {
        ebool aBuys = _isBuy[groupId][a];
        ebool opposite = FHE.xor(aBuys, _isBuy[groupId][b]);
        euint32 bid = FHE.select(aBuys, _prices[groupId][a], _prices[groupId][b]);
        euint32 ask = FHE.select(aBuys, _prices[groupId][b], _prices[groupId][a]);
        return FHE.and(opposite, FHE.le(ask, bid));
    }

    function _group(uint256 groupId) private view returns (Group storage group) {
        group = _groups[groupId];
        if (group.deadline == 0) revert UnknownGroup();
    }

    function _indexOf(Group storage group, address account) private view returns (uint256) {
        for (uint256 i = 0; i < SIZE; i++) {
            if (group.members[i] == account) return i;
        }
        revert NotMember();
    }
}
