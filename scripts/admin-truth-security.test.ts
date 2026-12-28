import assert from "node:assert/strict";
import {
  isOpenPipelineValueStatus,
  isProductionOrClosedValueStatus,
} from "../src/lib/booking-pipeline";
import { paymentCountsAsVerifiedRevenue } from "../src/lib/payments";

assert.equal(paymentCountsAsVerifiedRevenue({
  status: "succeeded",
  verificationStatus: "pending",
}), false);
assert.equal(paymentCountsAsVerifiedRevenue({
  status: "succeeded",
  verificationStatus: "verified",
}), true);

for (const status of ["new", "contacted", "lead", "qualified", "discovery", "proposal"]) {
  assert.equal(isOpenPipelineValueStatus(status), true, `${status} should be open pipeline`);
}
for (const status of ["scheduled", "booked", "production", "completed", "delivered"]) {
  assert.equal(
    isProductionOrClosedValueStatus(status),
    true,
    `${status} should be production/closed value`
  );
  assert.equal(isOpenPipelineValueStatus(status), false, `${status} must not be open pipeline`);
}

console.log("admin-truth-security tests passed");
