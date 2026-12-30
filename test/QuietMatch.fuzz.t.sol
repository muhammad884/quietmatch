// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {ebool, externalEbool, externalEuint32} from "encrypted-types/EncryptedTypes.sol";
import {TestFhevm} from "@fhevm/forge/TestFhevm.sol";
import {EncryptedInput, LibEncryptedInput} from "@fhevm/forge/LibEncryptedInput.sol";
import {TypedValue} from "@fhevm/forge/TypedValue.sol";
import {Harness} from "./QuietMatch.t.sol";

/// @notice Randomised tests against a plain reference model, on the cleartext FHEVM mock.
contract QuietMatchFuzzTest is TestFhevm {
    using LibEncryptedInput for EncryptedInput;

    Harness internal qm;
    address[5] internal who;
    uint256[5] internal keys;
    address internal outsider;
    uint256 internal id;
    uint64 internal deadline;

    function setUp() public override {
        super.setUp();
        qm = new Harness();
        string[5] memory names = ["a", "b", "c", "d", "e"];
        for (uint256 i = 0; i < 5; i++) {
            (who[i], keys[i]) = makeAddrAndKey(names[i]);
        }
        outsider = makeAddr("outsider");
        deadline = uint64(block.timestamp + 1 days);
        id = qm.createGroup(who, deadline, "BTC/USDT");
    }

    function _submit(uint256 from, uint8 ballot) internal {
        TypedValue[] memory v = new TypedValue[](6);
        for (uint256 i = 0; i < 4; i++) v[i] = tvBool((ballot >> i) & 1 == 1);
        v[4] = tvBool(_buys(from));
        v[5] = tvUint32(_price(from));
        EncryptedInput memory e = encryptValues(v, address(qm), who[from]);
        externalEbool[4] memory c;
        for (uint256 i = 0; i < 4; i++) c[i] = e.externalEboolAt(i);
        side = e.externalEboolAt(4);
        limit = e.externalEuint32At(5);
        bytes memory proof = e.inputProof();
        vm.prank(who[from]);
        qm.submit(id, c, side, limit, proof);
    }

    /// @dev Reference model: a ballot counts only if it names exactly the other member.
    function _picked(uint8 ballot, uint256 from, uint256 to) internal pure returns (bool) {
        uint256 slot = to < from ? to : to - 1;
        return ballot == uint8(1 << slot);
    }

    uint256 internal terms;
    externalEbool internal side;
    externalEuint32 internal limit;

    function _buys(uint256 i) internal view returns (bool) {
        return (terms >> i) & 1 == 1;
    }

    function _price(uint256 i) internal view returns (uint32) {
        return uint32(98 + ((terms >> (8 + i * 8)) % 5));
    }

    function _compatible(uint256 a, uint256 b) internal view returns (bool) {
        if (_buys(a) == _buys(b)) return false;
        return _buys(a) ? _price(a) >= _price(b) : _price(b) >= _price(a);
    }

    function _run(uint8[5] memory ballots, uint8 submitted) internal {
        for (uint256 i = 0; i < 5; i++) {
            if ((submitted >> i) & 1 == 1) _submit(i, ballots[i]);
        }
        vm.warp(deadline);
        qm.computeMatches(id);

        for (uint256 a = 0; a < 5; a++) {
            for (uint256 b = a + 1; b < 5; b++) {
                bool expected = (submitted >> a) & 1 == 1 && (submitted >> b) & 1 == 1
                    && _picked(ballots[a], a, b) && _picked(ballots[b], b, a) && _compatible(a, b);
                ebool h = qm.getMatch(id, who[a], who[b]);
                assertEq(decrypt(h, address(qm), keys[a]), expected, "result seen by first member");
                assertEq(decrypt(h, address(qm), keys[b]), expected, "result seen by second member");
                for (uint256 m = 0; m < 5; m++) {
                    assertEq(qm.allowed(h, who[m]), m == a || m == b, "only the pair is allowed");
                }
                assertFalse(qm.allowed(h, outsider), "outsider is never allowed");
            }
        }
    }

    /// @notice Honest ballots: each member picks one other member or nobody.
    /// forge-config: default.fuzz.runs = 200
    function testFuzz_oneChoiceEach(uint256 seed, uint8 submitted, uint256 t) public {
        uint8[5] memory ballots;
        for (uint256 i = 0; i < 5; i++) {
            uint256 r = (seed >> (i * 8)) % 5; // 0 to 3: that slot, 4: nobody
            ballots[i] = r == 4 ? 0 : uint8(1 << r);
        }
        terms = t;
        _run(ballots, submitted & 31);
    }

    /// @notice Hostile ballots: any mix of YES values. Two or more YES must void the ballot.
    /// forge-config: default.fuzz.runs = 200
    function testFuzz_anyBallot(uint8[5] memory raw, uint8 submitted, uint256 t) public {
        uint8[5] memory ballots;
        for (uint256 i = 0; i < 5; i++) ballots[i] = raw[i] & 15;
        terms = t;
        _run(ballots, submitted & 31);
    }
}
