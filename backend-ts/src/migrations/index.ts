import type { QueryInterface } from "sequelize";
import { SequelizeStorage, Umzug } from "umzug";
import { sequelize } from "../config/database";
import addGeorgiaToLocation from "./20260303015734-add-georgia-to-location";
import addReceiptIdToAllBets from "./20260626053315-add-receipt-id-to-all-bets";
import addUserProfileColumns from "./20260928000000-add-user-profile-columns";
import addChatMessages from "./20261004000000-add-chat-messages";
import addWithdrawablePoints from "./20261004010000-add-withdrawable-points";
import addWithdrawalRequests from "./20261004011000-add-withdrawal-requests";
import createSolFoundation from "./20261018000000-create-sol-foundation";
import createSolPaymentAttempts from "./20261018010000-create-sol-payment-attempts";
import solOpenIntentUniqueIndex from "./20261018020000-sol-open-intent-unique-index";
import adminArchivedReceipts from "./20261019000000-admin-archived-receipts";
import solWalletLedger from "./20261020000000-sol-wallet-ledger";
import solLedgerConstraints from "./20261020010000-sol-ledger-constraints";
import solPixCheckoutRecovery from "./20261025060000-sol-pix-checkout-recovery";
import solPayouts from "./20261030000000-sol-payouts";
import withdrawalArchive from "./20261030010000-withdrawal-archive";
import solWithdrawalRequests from "./20261030020000-sol-withdrawal-requests";
import solWithdrawRecipient from "./20261030030000-sol-withdraw-recipient";
import addBorrowablePoints from "./20261103000000-add-borrowable-points";
import borrowRequests from "./20261103010000-borrow-requests";
import borrowCreditAudit from "./20261103020000-borrow-credit-audit";
import borrowRepayments from "./20261103030000-borrow-repayments";
import borrowPixAttempts from "./20261103040000-borrow-pix-attempts";
import siteMaintenance from "./20261113000000-site-maintenance";
import drawResults from "./20261227000000-draw-results";
import drawResultCorrections from "./20261227010000-draw-result-corrections";
import drawResultReceiptWindow from "./20261227020000-draw-result-receipt-window";
import drawResultLoto4 from "./20261228000000-draw-result-loto4";

// Names keep the ".js" suffix that sequelize-cli recorded in SequelizeMeta, so migrations
// already applied by ../backend are recognised and not run twice.
const migrations = [
  { name: "20260303015734-add-georgia-to-location.js", ...addGeorgiaToLocation },
  { name: "20260626053315-add-receipt-id-to-all-bets.js", ...addReceiptIdToAllBets },
  { name: "20260928000000-add-user-profile-columns.js", ...addUserProfileColumns },
  { name: "20261004000000-add-chat-messages.js", ...addChatMessages },
  { name: "20261004010000-add-withdrawable-points.js", ...addWithdrawablePoints },
  { name: "20261004011000-add-withdrawal-requests.js", ...addWithdrawalRequests },
  { name: "20261018000000-create-sol-foundation.js", ...createSolFoundation },
  { name: "20261018010000-create-sol-payment-attempts.js", ...createSolPaymentAttempts },
  { name: "20261018020000-sol-open-intent-unique-index.js", ...solOpenIntentUniqueIndex },
  { name: "20261019000000-admin-archived-receipts.js", ...adminArchivedReceipts },
  { name: "20261020000000-sol-wallet-ledger.js", ...solWalletLedger },
  { name: "20261020010000-sol-ledger-constraints.js", ...solLedgerConstraints },
  { name: "20261025060000-sol-pix-checkout-recovery.js", ...solPixCheckoutRecovery },
  { name: "20261030000000-sol-payouts.js", ...solPayouts },
  { name: "20261030010000-withdrawal-archive.js", ...withdrawalArchive },
  { name: "20261030020000-sol-withdrawal-requests.js", ...solWithdrawalRequests },
  { name: "20261030030000-sol-withdraw-recipient.js", ...solWithdrawRecipient },
  { name: "20261103000000-add-borrowable-points.js", ...addBorrowablePoints },
  { name: "20261103010000-borrow-requests.js", ...borrowRequests },
  { name: "20261103020000-borrow-credit-audit.js", ...borrowCreditAudit },
  { name: "20261103030000-borrow-repayments.js", ...borrowRepayments },
  { name: "20261103040000-borrow-pix-attempts.js", ...borrowPixAttempts },
  { name: "20261113000000-site-maintenance.js", ...siteMaintenance },
  { name: "20261227000000-draw-results.js", ...drawResults },
  { name: "20261227010000-draw-result-corrections.js", ...drawResultCorrections },
  { name: "20261227020000-draw-result-receipt-window.js", ...drawResultReceiptWindow },
  { name: "20261228000000-draw-result-loto4.js", ...drawResultLoto4 },
];

export const migrator = new Umzug<QueryInterface>({
  migrations,
  context: sequelize.getQueryInterface(),
  storage: new SequelizeStorage({ sequelize, tableName: "SequelizeMeta" }),
  logger: console,
});
