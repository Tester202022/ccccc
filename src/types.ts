/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface Product {
  id: string;
  name: string;
  description: string;
  price: number;
  category: string;
  isAvailable: boolean;
  imageUrl?: string;
  sizeCodes?: Record<string, string>; // e.g. { "15x20": "872383", "20x30": "26362", ... }
}

export interface OrderItem {
  product: Product;
  quantity: number;
  size?: string;
}

export type OrderStatus = 'Pendente' | 'Em Produção' | 'Enviado' | 'Entregue' | 'Cancelado';

export interface Order {
  id: string;
  orderNumber: string;
  clientName: string;
  clientPhone: string;
  deliveryType: 'retirada' | 'entrega';
  deliveryAddress?: string;
  observations?: string;
  items: OrderItem[];
  total: number;
  date: string; // ISO string
  status: OrderStatus;
  adminNotes?: string;
}

export interface Settings {
  webhookUrl: string; // Google Sheet Apps Script webhook or trigger URL
  adminPassword?: string;
  shopName: string;
  categories: string[];
  predefinedClients?: string[]; // Pre-configured clients to choose from
}
