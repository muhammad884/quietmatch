// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {FHE, ebool, euint64} from "@fhevm/solidity/lib/FHE.sol";
import {ZamaBscConfig} from "@fhevm/solidity/config/ZamaConfig.sol";

/// @notice Testnet-only confidential token with an open faucet. It has no value.
/// Implements the handle-based part of ERC-7984 that QuietSettle uses.
contract ConfidentialTestToken is ZamaBscConfig {
    string public symbol;
    mapping(address => euint64) private _balances;
    mapping(address => mapping(address => uint48)) private _operators;

    error NotOperator();
    error NoBalance();
    error NotAllowed();

    constructor(string memory symbol_) {
        symbol = symbol_;
    }

    function faucet() public {
        euint64 next = FHE.add(_balances[msg.sender], FHE.asEuint64(1_000_000_000));
        _set(msg.sender, next);
    }

    /// @notice Test tokens and an operator permission in one transaction.
    function faucetAndSetOperator(address operator, uint48 until) external {
        faucet();
        setOperator(operator, until);
    }

    function confidentialBalanceOf(address account) external view returns (euint64) {
        return _balances[account];
    }

    function setOperator(address operator, uint48 until) public {
        _operators[msg.sender][operator] = until;
    }

    function isOperator(address holder, address spender) public view returns (bool) {
        return holder == spender || block.timestamp <= _operators[holder][spender];
    }

    function confidentialTransfer(address to, euint64 amount) external returns (euint64) {
        return _transfer(msg.sender, to, amount);
    }

    function confidentialTransferFrom(address from, address to, euint64 amount) external returns (euint64) {
        if (!isOperator(from, msg.sender)) revert NotOperator();
        return _transfer(from, to, amount);
    }

    /// @dev Like ERC-7984: an insufficient balance moves nothing instead of reverting.
    function _transfer(address from, address to, euint64 amount) private returns (euint64 sent) {
        if (!FHE.isSenderAllowed(amount)) revert NotAllowed();
        if (!FHE.isInitialized(_balances[from])) revert NoBalance();
        ebool enough = FHE.le(amount, _balances[from]);
        sent = FHE.select(enough, amount, FHE.asEuint64(0));
        _set(from, FHE.sub(_balances[from], sent));
        _set(to, FHE.add(_balances[to], sent));
        FHE.allowThis(sent);
        FHE.allowTransient(sent, msg.sender);
    }

    function _set(address account, euint64 value) private {
        _balances[account] = value;
        FHE.allowThis(value);
        FHE.allow(value, account);
    }
}
