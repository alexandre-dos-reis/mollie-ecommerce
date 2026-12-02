import { expect, test } from "bun:test";
import type { Client as MollieClient } from "mollie-api-typescript";
import { createMollieGateway } from "../src/mollie.ts";
import { money } from "../src/money.ts";
import type { CreatePaymentInput } from "../src/ports.ts";

type Line = { type: string; totalAmount: { value: string } };
type Request = {
  paymentRequest: { amount: { value: string }; lines?: Line[] };
};

/** A Mollie client that records the create request and answers with a payment. */
function recordingClient() {
  const requests: Request[] = [];
  const client = {
    payments: {
      create: async (request: Request) => {
        requests.push(request);
        return {
          id: "tr_1",
          status: "open",
          amount: request.paymentRequest.amount,
        };
      },
    },
  } as unknown as MollieClient;
  return { client, requests };
}

const input = (
  overrides: Partial<CreatePaymentInput> = {},
): CreatePaymentInput => ({
  orderId: "ord_1",
  description: "Order ord_1",
  amount: money(2990, "EUR"),
  lines: [
    {
      skuId: "mug",
      name: "Enamel mug",
      kind: "physical",
      quantity: 2,
      unitPrice: money(1250, "EUR"),
      total: money(2500, "EUR"),
    },
  ],
  shipping: money(490, "EUR"),
  ...overrides,
});

const cents = (value: string) => Math.round(Number(value) * 100);

test("shipping is sent as a shipping_fee line, so the lines add up to the amount", async () => {
  const { client, requests } = recordingClient();
  await createMollieGateway({ client }).createPayment(input());

  const { amount, lines } = requests[0]!.paymentRequest;
  expect(lines?.map((line) => line.type)).toEqual(["physical", "shipping_fee"]);
  expect(lines?.at(-1)?.totalAmount.value).toBe("4.90");
  const sum = lines!.reduce(
    (total, line) => total + cents(line.totalAmount.value),
    0,
  );
  expect(sum).toBe(cents(amount.value));
});

test("without shipping, no shipping_fee line is sent", async () => {
  const { client, requests } = recordingClient();
  await createMollieGateway({ client }).createPayment(
    input({ amount: money(2500, "EUR"), shipping: undefined }),
  );

  expect(requests[0]!.paymentRequest.lines?.map((line) => line.type)).toEqual([
    "physical",
  ]);
});
