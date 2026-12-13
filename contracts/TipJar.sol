// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import {Ownable} from "@openzeppelin/contracts/access/Ownable.sol";
import {Ownable2Step} from "@openzeppelin/contracts/access/Ownable2Step.sol";
import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import {SafeERC20} from "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";

/// @title TipJar
/// @notice Records USDC tips and transfers them directly to the current owner.
/// @dev Intended for Arc Testnet (chain ID 5042002). Amounts use USDC's six-decimal
/// base units. Native gas-token payments are not accepted by tip().
contract TipJar is Ownable2Step {
    using SafeERC20 for IERC20;

    error InvalidUsdcToken();
    error ZeroTipAmount();
    error MessageTooLong();
    error OwnershipRenunciationDisabled();

    /// @notice The USDC token supplied at deployment.
    IERC20 public immutable usdc;

    /// @notice Total amount tipped, in USDC base units, across all recipients.
    uint256 public totalTipped;

    /// @notice Total number of successful tips.
    uint256 public tipCount;

    /// @notice Total USDC base units tipped by each address.
    mapping(address => uint256) public tippedBy;

    /// @notice Emitted after a successful direct transfer to the current owner.
    /// @param tipper The address that supplied the USDC.
    /// @param amount The tip amount in USDC base units.
    /// @param message The tipper's message, limited to 140 bytes.
    event Tipped(address indexed tipper, uint256 amount, string message);

    /// @notice Initializes the recipient and immutable USDC token.
    /// @dev A zero creator reverts with OwnableInvalidOwner from OpenZeppelin.
    /// @param creator The nonzero initial owner and tip recipient.
    /// @param usdcToken The nonzero USDC ERC-20 token address.
    constructor(address creator, address usdcToken) Ownable(creator) {
        if (usdcToken == address(0)) revert InvalidUsdcToken();
        usdc = IERC20(usdcToken);
    }

    /// @notice Sends USDC directly from the caller to the current owner.
    /// @dev The caller must first approve this contract to spend the amount.
    /// No tip funds pass through this contract. Failed transfers revert accounting.
    /// @param amount The positive tip amount in USDC base units (1 USDC = 1e6).
    /// @param message A message of at most 140 bytes, not necessarily 140 characters.
    function tip(uint256 amount, string calldata message) external {
        if (amount == 0) revert ZeroTipAmount();
        if (bytes(message).length > 140) revert MessageTooLong();

        totalTipped += amount;
        tipCount += 1;
        tippedBy[msg.sender] += amount;

        usdc.safeTransferFrom(msg.sender, owner(), amount);
        emit Tipped(msg.sender, amount, message);
    }

    /// @notice Always reverts so the tip jar retains a nonzero recipient.
    /// @dev Ownership changes must use transferOwnership and acceptOwnership.
    function renounceOwnership() public view override onlyOwner {
        revert OwnershipRenunciationDisabled();
    }
}
