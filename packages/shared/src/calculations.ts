import Decimal from 'decimal.js';
import { MakingChargeType } from './enums';

export interface JewelleryItemCalculationInput {
  grossWeight: number | string;
  stoneWeight?: number | string;
  metalRatePerGram: number | string;
  makingChargeType: MakingChargeType;
  makingChargeValue: number | string;
  wastagePercent?: number | string;
  stoneCharges?: number | string;
  discountAmount?: number | string;
  isInterState?: boolean; // For GST: false = CGST (1.5%) + SGST (1.5%), true = IGST (3%)
  customGstRate?: number; // default 3% for jewellery
}

export interface JewelleryItemCalculationResult {
  grossWeight: string;
  stoneWeight: string;
  netWeight: string;
  metalRatePerGram: string;
  metalValue: string;
  wastagePercent: string;
  wastageWeight: string;
  wastageValue: string;
  makingChargeType: MakingChargeType;
  makingChargeValue: string;
  makingChargesTotal: string;
  stoneCharges: string;
  discountAmount: string;
  taxableValue: string;
  gstRate: string;
  cgstRate: string;
  sgstRate: string;
  igstRate: string;
  cgstAmount: string;
  sgstAmount: string;
  igstAmount: string;
  totalGst: string;
  finalTotal: string;
}

export function calculateJewelleryItem(input: JewelleryItemCalculationInput): JewelleryItemCalculationResult {
  const gross = new Decimal(input.grossWeight || 0);
  const stone = new Decimal(input.stoneWeight || 0);
  const net = gross.minus(stone).greaterThan(0) ? gross.minus(stone) : new Decimal(0);
  
  const rate = new Decimal(input.metalRatePerGram || 0);
  const metalValue = net.times(rate);

  const wastagePct = new Decimal(input.wastagePercent || 0);
  const wastageWeight = net.times(wastagePct.dividedBy(100));
  const wastageValue = wastageWeight.times(rate);

  const mcVal = new Decimal(input.makingChargeValue || 0);
  let makingChargesTotal = new Decimal(0);

  if (input.makingChargeType === MakingChargeType.PER_GRAM) {
    // Usually calculated on Gross weight or Net weight based on store policy, standard is gross weight
    makingChargesTotal = gross.times(mcVal);
  } else if (input.makingChargeType === MakingChargeType.PERCENTAGE) {
    makingChargesTotal = metalValue.times(mcVal.dividedBy(100));
  } else {
    // FLAT
    makingChargesTotal = mcVal;
  }

  const stoneChg = new Decimal(input.stoneCharges || 0);
  const discount = new Decimal(input.discountAmount || 0);

  const rawTaxable = metalValue.plus(wastageValue).plus(makingChargesTotal).plus(stoneChg).minus(discount);
  const taxableValue = rawTaxable.greaterThan(0) ? rawTaxable : new Decimal(0);

  const gstRateVal = new Decimal(input.customGstRate ?? 3); // 3% standard in India
  const isInterState = !!input.isInterState;

  let cgstRate = new Decimal(0);
  let sgstRate = new Decimal(0);
  let igstRate = new Decimal(0);

  let cgstAmount = new Decimal(0);
  let sgstAmount = new Decimal(0);
  let igstAmount = new Decimal(0);

  if (isInterState) {
    igstRate = gstRateVal;
    igstAmount = taxableValue.times(igstRate.dividedBy(100)).toDecimalPlaces(2, Decimal.ROUND_HALF_UP);
  } else {
    cgstRate = gstRateVal.dividedBy(2);
    sgstRate = gstRateVal.dividedBy(2);
    cgstAmount = taxableValue.times(cgstRate.dividedBy(100)).toDecimalPlaces(2, Decimal.ROUND_HALF_UP);
    sgstAmount = taxableValue.times(sgstRate.dividedBy(100)).toDecimalPlaces(2, Decimal.ROUND_HALF_UP);
  }

  const totalGst = cgstAmount.plus(sgstAmount).plus(igstAmount);
  const finalTotal = taxableValue.plus(totalGst).toDecimalPlaces(2, Decimal.ROUND_HALF_UP);

  return {
    grossWeight: gross.toFixed(3),
    stoneWeight: stone.toFixed(3),
    netWeight: net.toFixed(3),
    metalRatePerGram: rate.toFixed(2),
    metalValue: metalValue.toFixed(2),
    wastagePercent: wastagePct.toFixed(2),
    wastageWeight: wastageWeight.toFixed(3),
    wastageValue: wastageValue.toFixed(2),
    makingChargeType: input.makingChargeType,
    makingChargeValue: mcVal.toFixed(2),
    makingChargesTotal: makingChargesTotal.toFixed(2),
    stoneCharges: stoneChg.toFixed(2),
    discountAmount: discount.toFixed(2),
    taxableValue: taxableValue.toFixed(2),
    gstRate: gstRateVal.toFixed(2),
    cgstRate: cgstRate.toFixed(2),
    sgstRate: sgstRate.toFixed(2),
    igstRate: igstRate.toFixed(2),
    cgstAmount: cgstAmount.toFixed(2),
    sgstAmount: sgstAmount.toFixed(2),
    igstAmount: igstAmount.toFixed(2),
    totalGst: totalGst.toFixed(2),
    finalTotal: finalTotal.toFixed(2)
  };
}

export function formatINR(amount: number | string): string {
  const num = typeof amount === 'string' ? parseFloat(amount) : amount;
  if (isNaN(num)) return '₹0.00';
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 2
  }).format(num);
}
