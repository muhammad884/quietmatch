// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {FHE, ebool, euint8, externalEbool} from "@fhevm/solidity/lib/FHE.sol";
import {ZamaBscConfig} from "@fhevm/solidity/config/ZamaConfig.sol";

/// @title QuietMatch
/// @notice Confidential mutual-interest matching for groups of five wallets.
/// @dev No branch or revert ever depends on an encrypted value.
contract QuietMatch is ZamaBscConfig {
    uint256 private constant SIZE = 5;
    uint8 private constant ALL_SUBMITTED = 31; // binary 11111

    struct Group {
        address[5] members;
        uint64 deadline;
        uint8 submittedMask; // public: bit i set when member i has submitted
        bool computed;
    }

    uint256 public groupCount;
    mapping(uint256 => Group) internal _groups;
    // groupId => from member index => to member index. Only this contract is allowed.
    mapping(uint256 => mapping(uint256 => mapping(uint256 => ebool))) internal _choices;
    // groupId => lower index => higher index. Allowed to the pair only.
    mapping(uint256 => mapping(uint256 => mapping(uint256 => ebool))) internal _matches;

    event GroupCreated(uint256 indexed groupId, address indexed creator, address[5] members, uint64 deadline);
    event Submitted(uint256 indexed groupId, address indexed member);
    event MatchesComputed(uint256 indexed groupId);

    error ZeroMember();
    error DuplicateMember();
    error DeadlineNotInFuture();
    error UnknownGroup();
    error NotMember();
    error SamePair();
    error DeadlinePassed();
    error AlreadySubmitted();
    error AlreadyComputed();
    error NotReady();
    error NotComputed();

    function createGroup(address[5] calldata members, uint64 deadline) external returns (uint256 groupId) {
        if (deadline <= block.timestamp) revert DeadlineNotInFuture();
        for (uint256 i = 0; i < SIZE; i++) {
            if (members[i] == address(0)) revert ZeroMember();
            for (uint256 j = i + 1; j < SIZE; j++) {
                if (members[i] == members[j]) revert DuplicateMember();
            }
        }

        groupId = ++groupCount;
        _groups[groupId].members = members;
        _groups[groupId].deadline = deadline;

        emit GroupCreated(groupId, msg.sender, members, deadline);
    }

    /// @param choices One encrypted boolean per other member, in member order, skipping the sender.
    function submit(uint256 groupId, externalEbool[4] calldata choices, bytes calldata inputProof) external {
        Group storage group = _group(groupId);
        uint256 me = _indexOf(group, msg.sender);
        if (block.timestamp >= group.deadline) revert DeadlinePassed();
        uint8 bit = uint8(1 << me);
        if (group.submittedMask & bit != 0) revert AlreadySubmitted();
        group.submittedMask |= bit;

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

    function hasSubmitted(uint256 groupId, address member) external view returns (bool) {
        Group storage group = _group(groupId);
        return group.submittedMask & uint8(1 << _indexOf(group, member)) != 0;
    }

    function _computePair(Group storage group, uint256 groupId, uint256 a, uint256 b) private {
        uint8 pair = uint8((1 << a) | (1 << b));
        ebool result;
        if (group.submittedMask & pair == pair) {
            result = FHE.and(_choices[groupId][a][b], _choices[groupId][b][a]);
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
