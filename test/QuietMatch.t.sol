// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {ebool, externalEbool, externalEuint32} from "encrypted-types/EncryptedTypes.sol";
import {FHE} from "@fhevm/solidity/lib/FHE.sol";
import {TestFhevm} from "@fhevm/forge/TestFhevm.sol";
import {EncryptedInput, LibEncryptedInput} from "@fhevm/forge/LibEncryptedInput.sol";
import {TypedValue} from "@fhevm/forge/TypedValue.sol";
import {ICleartextErrors} from "@fhevm/forge/ICleartextErrors.sol";
import {QuietMatch} from "../src/QuietMatch.sol";

/// @dev Test-only: exposes stored choice handles so their permissions can be checked.
contract Harness is QuietMatch {
    function choiceHandle(uint256 id, uint256 from, uint256 to) external view returns (ebool) {
        return _choices[id][from][to];
    }

    function allowed(ebool handle, address account) external view returns (bool) {
        return FHE.isAllowed(handle, account);
    }
}

contract QuietMatchTest is TestFhevm {
    using LibEncryptedInput for EncryptedInput;

    uint256 private constant NOBODY = 99;

    Harness internal qm;
    address[5] internal who;
    uint256[5] internal keys;
    address internal outsider;
    uint256 internal outsiderKey;
    uint256 internal id;
    uint64 internal deadline;

    function setUp() public override {
        super.setUp();
        qm = new Harness();
        string[5] memory names = ["a", "b", "c", "d", "e"];
        for (uint256 i = 0; i < 5; i++) {
            (who[i], keys[i]) = makeAddrAndKey(names[i]);
        }
        (outsider, outsiderKey) = makeAddrAndKey("outsider");
        deadline = uint64(block.timestamp + 1 days);
        id = qm.createGroup(who, deadline, "BTC/USDT");
    }

    // ---------- helpers ----------

    function _pick(uint256 from, uint256 to) internal pure returns (bool[4] memory yes) {
        if (to != NOBODY) yes[to < from ? to : to - 1] = true;
    }

    bool internal nextBuy;
    uint32 internal nextPrice = 100;
    externalEbool internal side;
    externalEuint32 internal limit;

    function _encrypt(address user, bool[4] memory yes)
        internal
        returns (externalEbool[4] memory c, bytes memory proof)
    {
        TypedValue[] memory v = new TypedValue[](6);
        for (uint256 i = 0; i < 4; i++) v[i] = tvBool(yes[i]);
        v[4] = tvBool(nextBuy);
        v[5] = tvUint32(nextPrice);
        EncryptedInput memory e = encryptValues(v, address(qm), user);
        for (uint256 i = 0; i < 4; i++) c[i] = e.externalEboolAt(i);
        side = e.externalEboolAt(4);
        limit = e.externalEuint32At(5);
        proof = e.inputProof();
    }

    function _submitRaw(uint256 from, bool[4] memory yes) internal {
        (externalEbool[4] memory c, bytes memory proof) = _encrypt(who[from], yes);
        vm.prank(who[from]);
        qm.submit(id, c, side, limit, proof);
    }

    function _submit(uint256 from, uint256 to) internal {
        nextBuy = from < to; // lower index buys, higher index sells
        _submitRaw(from, _pick(from, to));
    }

    function _submitAll(uint256[5] memory picks) internal {
        for (uint256 i = 0; i < 5; i++) _submit(i, picks[i]);
    }

    function tryDecrypt(ebool h, uint256 key) external returns (bool) {
        return decrypt(h, address(qm), key);
    }

    function tryDecryptPublic(ebool h) external returns (bool) {
        return decryptPublic(h);
    }

    function _assertDenied(ebool h, address user, uint256 key) internal {
        vm.expectRevert(
            abi.encodeWithSelector(
                ICleartextErrors.CleartextErrorUserNotAuthorizedForDecrypt.selector, ebool.unwrap(h), user
            )
        );
        this.tryDecrypt(h, key);
    }

    /// @dev Both members of every pair decrypt; only the listed pairs may be true.
    function _assertMatches(uint256 x, uint256 y, uint256 z, uint256 w) internal {
        for (uint256 a = 0; a < 5; a++) {
            for (uint256 b = a + 1; b < 5; b++) {
                ebool h = qm.getMatch(id, who[a], who[b]);
                bool expected = (a == x && b == y) || (a == z && b == w);
                assertEq(decrypt(h, address(qm), keys[a]), expected);
                assertEq(decrypt(h, address(qm), keys[b]), expected);
            }
        }
    }

    function _assertNoMatches() internal {
        _assertMatches(NOBODY, NOBODY, NOBODY, NOBODY);
    }

    // ---------- matching ----------

    function test_allNobody() public {
        _submitAll([NOBODY, NOBODY, NOBODY, NOBODY, NOBODY]);
        qm.computeMatches(id);
        _assertNoMatches();
    }

    function test_oneSided() public {
        _submitAll([uint256(1), 2, 3, 4, 0]);
        qm.computeMatches(id);
        _assertNoMatches();
    }

    function test_mutual() public {
        _submitAll([uint256(1), 0, 3, 2, NOBODY]);
        qm.computeMatches(id);
        _assertMatches(0, 1, 2, 3);
    }

    function test_missingSubmissionCountsAsNo() public {
        _submit(0, 4); // member 4 never submits
        _submit(1, 2);
        _submit(2, 1);
        vm.warp(deadline);
        qm.computeMatches(id);
        _assertMatches(1, 2, NOBODY, NOBODY);
    }

    function test_twoYesVoidsAllOfThatMembersChoices() public {
        bool[4] memory two;
        two[0] = true; // member 1
        two[1] = true; // member 2
        _submitRaw(0, two); // does not revert
        _submit(1, 0);
        _submit(2, 0);
        _submit(3, 4);
        _submit(4, 3);
        qm.computeMatches(id);
        _assertMatches(3, 4, NOBODY, NOBODY);
    }

    function test_fourYesVoids() public {
        _submitRaw(0, [true, true, true, true]);
        _submit(1, 0);
        vm.warp(deadline);
        qm.computeMatches(id);
        _assertNoMatches();
    }

    function test_threeYesVoids() public {
        _submitRaw(0, [true, true, true, false]);
        _submit(1, 0);
        _submit(2, 0);
        _submit(3, 0);
        vm.warp(deadline);
        qm.computeMatches(id);
        _assertNoMatches();
    }

    function test_eachOfTheTenPairsCanMatch() public {
        disableHCULimits(); // forge runs all ten groups in one transaction; the network caps each transaction separately
        for (uint256 a = 0; a < 5; a++) {
            for (uint256 b = a + 1; b < 5; b++) {
                id = qm.createGroup(who, uint64(block.timestamp + 1 days), "BTC/USDT");
                _submit(a, b);
                _submit(b, a);
                vm.warp(block.timestamp + 1 days);
                qm.computeMatches(id);
                _assertMatches(a, b, NOBODY, NOBODY);
            }
        }
    }

    // ---------- access control ----------

    /// @dev Ten distinct handles, each allowed to the contract and its own pair only.
    function _assertIsolatedPairs() internal {
        bytes32[] memory seen = new bytes32[](10);
        uint256 n;
        for (uint256 a = 0; a < 5; a++) {
            for (uint256 b = a + 1; b < 5; b++) {
                ebool h = qm.getMatch(id, who[a], who[b]);
                for (uint256 k = 0; k < n; k++) assertTrue(seen[k] != ebool.unwrap(h), "shared handle");
                seen[n++] = ebool.unwrap(h);

                assertTrue(qm.allowed(h, address(qm)));
                assertFalse(qm.allowed(h, outsider));
                assertFalse(qm.allowed(h, address(this)));
                _assertDenied(h, outsider, outsiderKey);
                for (uint256 m = 0; m < 5; m++) {
                    bool inPair = m == a || m == b;
                    assertEq(qm.allowed(h, who[m]), inPair);
                    if (inPair) decrypt(h, address(qm), keys[m]);
                    else _assertDenied(h, who[m], keys[m]);
                }
            }
        }
    }

    function test_isolationWhenEveryoneSubmits() public {
        _submitAll([uint256(1), 0, 3, 2, NOBODY]);
        qm.computeMatches(id);
        _assertIsolatedPairs();
    }

    function test_isolationWhenNobodySubmits() public {
        vm.warp(deadline);
        qm.computeMatches(id);
        _assertIsolatedPairs();
        _assertNoMatches();
    }

    function test_isolationWithSomeMissing() public {
        _submit(0, 1);
        _submit(1, 0);
        vm.warp(deadline);
        qm.computeMatches(id);
        _assertIsolatedPairs();
        _assertMatches(0, 1, NOBODY, NOBODY);
    }

    function _trade(bool buy0, uint32 price0, bool buy1, uint32 price1) internal returns (bool) {
        nextBuy = buy0;
        nextPrice = price0;
        _submitRaw(0, _pick(0, 1));
        nextBuy = buy1;
        nextPrice = price1;
        _submitRaw(1, _pick(1, 0));
        vm.warp(deadline);
        qm.computeMatches(id);
        return decrypt(qm.getMatch(id, who[0], who[1]), address(qm), keys[0]);
    }

    function test_sameSideNeverMatches() public {
        assertFalse(_trade(true, 100, true, 100));
    }

    function test_buyerBelowSellerDoesNotMatch() public {
        assertFalse(_trade(true, 99, false, 100));
    }

    function test_buyerAboveSellerMatches() public {
        assertTrue(_trade(false, 100, true, 101));
    }

    function test_rejectsNonMemberLookups() public {
        vm.expectRevert(QuietMatch.NotMember.selector);
        qm.getMatch(id, who[0], outsider);
        vm.expectRevert(QuietMatch.NotMember.selector);
        qm.hasSubmitted(id, outsider);
        vm.expectRevert(QuietMatch.SamePair.selector);
        qm.getMatch(id, who[0], who[0]);
    }

    function test_onlyThePairCanDecrypt() public {
        _submitAll([uint256(1), 0, NOBODY, NOBODY, NOBODY]);
        qm.computeMatches(id);
        ebool h = qm.getMatch(id, who[0], who[1]);
        _assertDenied(h, who[2], keys[2]);
        _assertDenied(h, outsider, outsiderKey);
        ebool noMatch = qm.getMatch(id, who[2], who[3]);
        _assertDenied(noMatch, who[0], keys[0]);
        _assertDenied(noMatch, outsider, outsiderKey);
    }

    function test_nobodyCanDecryptAChoice() public {
        _submitAll([uint256(1), 0, 3, 2, 0]);
        for (uint256 from = 0; from < 5; from++) {
            for (uint256 to = 0; to < 5; to++) {
                if (from == to) continue;
                ebool h = qm.choiceHandle(id, from, to);
                assertTrue(qm.allowed(h, address(qm)));
                for (uint256 m = 0; m < 5; m++) assertFalse(qm.allowed(h, who[m]));
                assertFalse(qm.allowed(h, outsider));
                assertFalse(qm.allowed(h, address(this))); // group creator
            }
        }
        ebool own = qm.choiceHandle(id, 0, 1);
        _assertDenied(own, who[0], keys[0]);
        _assertDenied(own, who[1], keys[1]);
    }

    function test_nothingIsPubliclyDecryptable() public {
        _submitAll([uint256(1), 0, NOBODY, NOBODY, NOBODY]);
        qm.computeMatches(id);
        ebool choice = qm.choiceHandle(id, 0, 1);
        ebool result = qm.getMatch(id, who[0], who[1]);
        vm.expectRevert();
        this.tryDecryptPublic(choice);
        vm.expectRevert();
        this.tryDecryptPublic(result);
    }

    function test_cannotReuseAnotherMembersCiphertext() public {
        (externalEbool[4] memory c, bytes memory proof) = _encrypt(who[0], _pick(0, 1));
        vm.prank(who[1]);
        vm.expectRevert();
        qm.submit(id, c, side, limit, proof);
    }

    // ---------- rules ----------

    function test_rejectsBadGroups() public {
        address[5] memory m = who;
        m[4] = who[0];
        vm.expectRevert(QuietMatch.DuplicateMember.selector);
        qm.createGroup(m, deadline, "BTC/USDT");

        m[4] = address(0);
        vm.expectRevert(QuietMatch.ZeroMember.selector);
        qm.createGroup(m, deadline, "BTC/USDT");

        vm.expectRevert(QuietMatch.DeadlineNotInFuture.selector);
        qm.createGroup(who, uint64(block.timestamp), "BTC/USDT");
    }

    function test_rejectsNonMember() public {
        (externalEbool[4] memory c, bytes memory proof) = _encrypt(outsider, _pick(0, 1));
        vm.prank(outsider);
        vm.expectRevert(QuietMatch.NotMember.selector);
        qm.submit(id, c, side, limit, proof);
    }

    function test_rejectsRepeatSubmission() public {
        _submit(0, 1);
        (externalEbool[4] memory c, bytes memory proof) = _encrypt(who[0], _pick(0, 2));
        vm.prank(who[0]);
        vm.expectRevert(QuietMatch.AlreadySubmitted.selector);
        qm.submit(id, c, side, limit, proof);
    }

    function test_rejectsLateSubmission() public {
        (externalEbool[4] memory c, bytes memory proof) = _encrypt(who[0], _pick(0, 1));
        vm.warp(deadline);
        vm.prank(who[0]);
        vm.expectRevert(QuietMatch.DeadlinePassed.selector);
        qm.submit(id, c, side, limit, proof);
    }

    function test_computeTiming() public {
        _submit(0, 1);
        vm.expectRevert(QuietMatch.NotReady.selector);
        qm.computeMatches(id);

        vm.expectRevert(QuietMatch.NotComputed.selector);
        qm.getMatch(id, who[0], who[1]);

        vm.warp(deadline);
        vm.prank(outsider); // anyone may compute
        qm.computeMatches(id);

        vm.expectRevert(QuietMatch.AlreadyComputed.selector);
        qm.computeMatches(id);
    }

    function test_computeEarlyOnceAllSubmitted() public {
        _submitAll([NOBODY, NOBODY, NOBODY, NOBODY, NOBODY]);
        qm.computeMatches(id);
        (,,, bool computed) = qm.getGroup(id);
        assertTrue(computed);
    }

    function test_idsAndPublicViews() public {
        uint256 second = qm.createGroup(who, deadline, "BTC/USDT");
        assertEq(second, id + 1);

        _submit(0, 1);
        _submit(3, NOBODY);
        (address[5] memory members, uint64 d, uint8 count, bool computed) = qm.getGroup(id);
        assertEq(members[2], who[2]);
        assertEq(d, deadline);
        assertEq(count, 2);
        assertFalse(computed);
        assertTrue(qm.hasSubmitted(id, who[0]));
        assertFalse(qm.hasSubmitted(id, who[1]));
        assertFalse(qm.hasSubmitted(second, who[0]));

        vm.expectRevert(QuietMatch.UnknownGroup.selector);
        qm.getGroup(12345);
    }
}
