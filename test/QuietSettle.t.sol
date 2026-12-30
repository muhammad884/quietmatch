// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {externalEbool, externalEuint32} from "encrypted-types/EncryptedTypes.sol";
import {TestFhevm} from "@fhevm/forge/TestFhevm.sol";
import {EncryptedInput, LibEncryptedInput} from "@fhevm/forge/LibEncryptedInput.sol";
import {TypedValue} from "@fhevm/forge/TypedValue.sol";
import {QuietSettle, IConfidentialToken} from "../src/QuietSettle.sol";
import {ConfidentialTestToken} from "../src/ConfidentialTestToken.sol";

/// @dev Cleartext mock: checks the money arithmetic and rules, not real cryptography.
/// Isolation makes every call its own transaction, as on chain, so HCU limits apply per call.
/// forge-config: default.isolate = true
contract QuietSettleTest is TestFhevm {
    using LibEncryptedInput for EncryptedInput;

    uint256 private constant NOBODY = 99;
    uint64 private constant START = 1_000_000_000;

    QuietSettle internal qs;
    ConfidentialTestToken internal base;
    ConfidentialTestToken internal quote;
    address[5] internal who;
    uint256[5] internal keys;
    uint256 internal id;

    function setUp() public override {
        super.setUp();
        base = new ConfidentialTestToken("tBTC");
        quote = new ConfidentialTestToken("tUSD");
        qs = new QuietSettle(IConfidentialToken(address(base)), IConfidentialToken(address(quote)));
        string[5] memory names = ["a", "b", "c", "d", "e"];
        for (uint256 i = 0; i < 5; i++) {
            (who[i], keys[i]) = makeAddrAndKey(names[i]);
            vm.startPrank(who[i]);
            base.faucet();
            quote.faucet();
            base.setOperator(address(qs), type(uint48).max);
            quote.setOperator(address(qs), type(uint48).max);
            vm.stopPrank();
        }
        id = qs.createGroup(who, uint64(block.timestamp + 1 days));
    }

    function _submit(uint256 from, uint256 to, bool buy, uint32 price, uint32 amount) internal {
        TypedValue[] memory v = new TypedValue[](7);
        for (uint256 i = 0; i < 4; i++) {
            v[i] = tvBool(to != NOBODY && i == (to < from ? to : to - 1));
        }
        v[4] = tvBool(buy);
        v[5] = tvUint32(price);
        v[6] = tvUint32(amount);
        EncryptedInput memory e = encryptValues(v, address(qs), who[from]);
        externalEbool[4] memory c;
        for (uint256 i = 0; i < 4; i++) c[i] = e.externalEboolAt(i);
        externalEbool side = e.externalEboolAt(4);
        externalEuint32 limit = e.externalEuint32At(5);
        externalEuint32 size = e.externalEuint32At(6);
        bytes memory proof = e.inputProof();
        vm.prank(who[from]);
        qs.submit(id, c, side, limit, size, proof);
    }

    /// @dev Three pairs per transaction keeps one call under the FHE computation limit.
    function _settle(uint256 batches) internal {
        for (uint256 i = 0; i < batches; i++) qs.settle(id, 3);
    }

    function _run(uint32 bid, uint32 buySize, uint32 ask, uint32 sellSize) internal {
        _submit(0, 1, true, bid, buySize);
        _submit(1, 0, false, ask, sellSize);
        for (uint256 i = 2; i < 5; i++) _submit(i, NOBODY, false, 0, 0);
        _settle(4);
        for (uint256 i = 0; i < 5; i++) {
            vm.prank(who[i]);
            qs.withdraw(id);
        }
    }

    function _expect(uint256 i, uint64 baseAmount, uint64 quoteAmount) internal {
        assertEq(decrypt(base.confidentialBalanceOf(who[i]), address(base), keys[i]), baseAmount);
        assertEq(decrypt(quote.confidentialBalanceOf(who[i]), address(quote), keys[i]), quoteAmount);
    }

    function test_partialFillAtMidpoint() public {
        _run(110, 10, 90, 4);
        _expect(0, START + 4, START - 400);
        _expect(1, START - 4, START + 400);
        for (uint256 i = 2; i < 5; i++) _expect(i, START, START);
    }

    function test_priceGapMovesNothing() public {
        _run(99, 10, 100, 10);
        for (uint256 i = 0; i < 5; i++) _expect(i, START, START);
    }

    function test_underfundedBuyerCannotTrade() public {
        _run(2_000_000, 1_000, 100, 5); // owes 2,000,000,000 quote but holds 1,000,000,000
        for (uint256 i = 0; i < 5; i++) _expect(i, START, START);
    }

    function test_cannotWithdrawTwice() public {
        _run(100, 1, 100, 1);
        vm.prank(who[0]);
        vm.expectRevert(QuietSettle.NothingToWithdraw.selector);
        qs.withdraw(id);
    }

    function test_cannotWithdrawBeforeAllPairsSettle() public {
        for (uint256 i = 0; i < 5; i++) _submit(i, NOBODY, false, 0, 0);
        _settle(3);
        vm.prank(who[0]);
        vm.expectRevert(QuietSettle.NotSettled.selector);
        qs.withdraw(id);
    }
}
