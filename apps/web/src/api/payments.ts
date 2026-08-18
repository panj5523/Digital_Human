import type { CreateOrderResult, OrderRecord } from "../types";
import { apiRequest } from "./http";

export const createOrder = (productId: string) =>
  apiRequest<CreateOrderResult>("/pay/create-order", {
    method: "POST",
    body: JSON.stringify({ productId }),
  });

export const getOrders = () => apiRequest<OrderRecord[]>("/orders");

export const payOrder = (orderId: string) =>
  apiRequest<OrderRecord>(`/orders/${encodeURIComponent(orderId)}/pay`, {
    method: "POST",
  });
