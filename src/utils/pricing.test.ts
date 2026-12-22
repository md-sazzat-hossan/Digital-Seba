import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateApplicationFees,
  calculateRemainingBalance,
  normalizeBdPhone,
  isValidBdPhone,
  isValidTransactionId,
  formatTaka,
  generateApplicationCode,
  buildCompletionSms,
} from './pricing';

test('first-order 50% discount calculates exact example from specification', () => {
  const result = calculateApplicationFees({
    regularFee: 500,
    serviceDiscountEligible: true,
    globalDiscountActive: true,
    globalDiscountPercent: 50,
    userHasUsedDiscount: false,
    advanceAmount: 20,
  });

  assert.equal(result.originalFee, 500);
  assert.equal(result.discountEligible, true);
  assert.equal(result.discountPercent, 50);
  assert.equal(result.discountAmount, 250);
  assert.equal(result.finalFee, 250);
  assert.equal(result.advanceRequired, 20);
  assert.equal(result.remainingAfterAdvance, 230);
});

test('returning customer (or customer who cancelled discounted order) gets regular fee', () => {
  const result = calculateApplicationFees({
    regularFee: 500,
    serviceDiscountEligible: true,
    globalDiscountActive: true,
    globalDiscountPercent: 50,
    userHasUsedDiscount: true,
    advanceAmount: 20,
  });

  assert.equal(result.discountEligible, false);
  assert.equal(result.discountAmount, 0);
  assert.equal(result.finalFee, 500);
  assert.equal(result.advanceRequired, 20);
  assert.equal(result.remainingAfterAdvance, 480);
});

test('disabled global discount or ineligible service charges regular fee', () => {
  const disabledGlobal = calculateApplicationFees({
    regularFee: 400,
    serviceDiscountEligible: true,
    globalDiscountActive: false,
    globalDiscountPercent: 50,
    userHasUsedDiscount: false,
  });
  assert.equal(disabledGlobal.discountAmount, 0);
  assert.equal(disabledGlobal.finalFee, 400);

  const ineligibleService = calculateApplicationFees({
    regularFee: 300,
    serviceDiscountEligible: false,
    globalDiscountActive: true,
    globalDiscountPercent: 50,
    userHasUsedDiscount: false,
  });
  assert.equal(ineligibleService.discountAmount, 0);
  assert.equal(ineligibleService.finalFee, 300);
});

test('advance payment caps at final fee when final fee is lower than advance', () => {
  const result = calculateApplicationFees({
    regularFee: 30,
    serviceDiscountEligible: true,
    globalDiscountActive: true,
    globalDiscountPercent: 50,
    userHasUsedDiscount: false,
    advanceAmount: 20,
  });
  assert.equal(result.finalFee, 15);
  assert.equal(result.advanceRequired, 15);
  assert.equal(result.remainingAfterAdvance, 0);
});

test('remaining balance deducts approved payments and never goes negative', () => {
  assert.equal(calculateRemainingBalance(250, 20), 230);
  assert.equal(calculateRemainingBalance(250, 250), 0);
  assert.equal(calculateRemainingBalance(250, 300), 0);
});

test('Bangladesh phone normalization and validation handles +880 and Bengali digits', () => {
  assert.equal(normalizeBdPhone('+8801712345678'), '01712345678');
  assert.equal(normalizeBdPhone('০১৭১২৩৪৫৬৭৮'), '01712345678');
  assert.equal(isValidBdPhone('01712345678'), true);
  assert.equal(isValidBdPhone('01999888777'), true);
  assert.equal(isValidBdPhone('01212345678'), false);
  assert.equal(isValidBdPhone('0171234567'), false);
});

test('transaction ID validation accepts realistic bKash/Rocket IDs and rejects junk', () => {
  assert.equal(isValidTransactionId('BL49KX82QM'), true);
  assert.equal(isValidTransactionId('98234156'), true);
  assert.equal(isValidTransactionId('12'), false);
  assert.equal(isValidTransactionId('TRX ID!'), false);
});

test('currency formatting, application code, and Bengali completion SMS', () => {
  assert.equal(formatTaka(500, 'bn'), '৳৫০০');
  assert.equal(formatTaka(1250, 'en'), '৳1,250');
  assert.equal(generateApplicationCode(42, 2026), 'DSP-2026-00042');
  const sms = buildCompletionSms('DSP-2026-00042');
  assert.ok(sms.includes('#DSP-2026-00042'));
  assert.ok(sms.includes('সফলভাবে সম্পন্ন হয়েছে'));
});
