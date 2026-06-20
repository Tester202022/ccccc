/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import express from 'express';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { createServer as createViteServer } from 'vite';

let __filename = '';
let __dirname = '';
try {
  if (typeof import.meta !== 'undefined' && import.meta.url && import.meta.url.startsWith('file:')) {
    __filename = fileURLToPath(import.meta.url);
    __dirname = path.dirname(__filename);
  }
} catch (e) {
  // Safe fallback
}

const PORT = process.env.PORT ? parseInt(process.env.PORT) : 3000;
const DATA_DIR = path.join(process.cwd(), 'data');
const UPLOADS_DIR = path.join(process.cwd(), 'uploads');

// Ensure data files exist with clean default structures
if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}
if (!fs.existsSync(UPLOADS_DIR)) {
  fs.mkdirSync(UPLOADS_DIR, { recursive: true });
}

const PRODUCTS_PATH = path.join(DATA_DIR, 'products.json');
const ORDERS_PATH = path.join(DATA_DIR, 'orders.json');
const SETTINGS_PATH = path.join(DATA_DIR, 'settings.json');

const defaultProducts = [
  {
    id: "p1",
    name: "Sacola Kraft Parda Ecológica P (18x22x9cm)",
    description: "Sacola de papel Kraft resistente, ideal para presentes, roupas e entregas sustentáveis.",
    price: 1.80,
    category: "Sacolas de Papel",
    isAvailable: true
  },
  {
    id: "p2",
    name: "Sacola Kraft Parda M (24x32x10cm)",
    description: "Perfeita para calçados, roupas e kits maiores. Papel kraft gramatura 80g com alça torcida super resistente.",
    price: 2.20,
    category: "Sacolas de Papel",
    isAvailable: true
  },
  {
    id: "p3",
    name: "Sacola Plástica Boca de Palhaço 30x40cm (Pct 50un)",
    description: "Sacola de PEBD brilhante com alça vazada. Ideal para confecções, cosméticos e uso comercial geral.",
    price: 32.90,
    category: "Sacolas Plásticas",
    isAvailable: true
  },
  {
    id: "p4",
    name: "Caixa Sedex de Papelão Microondulado (16x11x6cm)",
    description: "Caixa montável padrão Correios para envios de e-commerce. Super protetora e fácil de montar.",
    price: 1.50,
    category: "Caixas e Correios",
    isAvailable: true
  },
  {
    id: "p5",
    name: "Sacola Kraft Personalizada com sua Logo",
    description: "Sacolas customizadas com silk-screen de excelente fixação. Ideal para expandir a identidade de sua marca.",
    price: 4.50,
    category: "Sacolas Personalizadas",
    isAvailable: true
  }
];

const defaultSettings = {
  shopName: "SouPlastic Indústria",
  webhookUrl: "",
  adminPassword: "@SouPlastic123@",
  categories: ["Sacolas de Papel", "Sacolas Plásticas", "Caixas e Correios", "Sacolas Personalizadas"],
  predefinedClients: ["Lojista Alpha", "Boutique Silva", "Atacado Souza", "Mercado Estrela", "Emporium Delivery"]
};

// Se os arquivos já existirem mas forem do tema antigo (comida/bolos ou nome antigo), nós redefinimos para sacolas
let oldFoodTheme = false;
let productsValid = false;
if (fs.existsSync(PRODUCTS_PATH)) {
  try {
    const rawContent = fs.readFileSync(PRODUCTS_PATH, 'utf8').trim();
    if (rawContent) {
      const existing = JSON.parse(rawContent);
      if (Array.isArray(existing)) {
        productsValid = true;
        if (existing.length > 0 && (existing[0].category === 'Bolos' || existing[0].name.includes('Bolo'))) {
          oldFoodTheme = true;
        }
      }
    }
  } catch (e) {}
}

let oldNameTheme = false;
let settingsValid = false;
if (fs.existsSync(SETTINGS_PATH)) {
  try {
    const rawContent = fs.readFileSync(SETTINGS_PATH, 'utf8').trim();
    if (rawContent) {
      const setts = JSON.parse(rawContent);
      if (setts && typeof setts === 'object' && !Array.isArray(setts)) {
        settingsValid = true;
        if (setts.shopName === "Sacolas & Embalagens Express" || setts.shopName === "Meus Pedidos Rápidos" || !setts.shopName) {
          oldNameTheme = true;
        }
        if (setts.adminPassword === "admin" || !setts.adminPassword) {
          setts.adminPassword = "@SouPlastic123@";
          fs.writeFileSync(SETTINGS_PATH, JSON.stringify(setts, null, 2), 'utf8');
        }
      }
    }
  } catch (e) {}
}

let ordersValid = false;
if (fs.existsSync(ORDERS_PATH)) {
  try {
    const rawContent = fs.readFileSync(ORDERS_PATH, 'utf8').trim();
    if (rawContent) {
      const existing = JSON.parse(rawContent);
      if (Array.isArray(existing)) {
        ordersValid = true;
      }
    }
  } catch (e) {}
}

if (!productsValid || oldFoodTheme) {
  fs.writeFileSync(PRODUCTS_PATH, JSON.stringify(defaultProducts, null, 2), 'utf8');
}
if (!ordersValid) {
  fs.writeFileSync(ORDERS_PATH, JSON.stringify([], null, 2), 'utf8');
}
if (!settingsValid || oldNameTheme) {
  fs.writeFileSync(SETTINGS_PATH, JSON.stringify(defaultSettings, null, 2), 'utf8');
}

// Helper utilities for file access
function readJsonFile<T>(filePath: string): T {
  try {
    if (!fs.existsSync(filePath)) {
      if (filePath.endsWith('settings.json')) return defaultSettings as unknown as T;
      if (filePath.endsWith('products.json')) return defaultProducts as unknown as T;
      return [] as unknown as T;
    }
    const data = fs.readFileSync(filePath, 'utf8').trim();
    if (!data) {
      if (filePath.endsWith('settings.json')) return defaultSettings as unknown as T;
      if (filePath.endsWith('products.json')) return defaultProducts as unknown as T;
      return [] as unknown as T;
    }
    return JSON.parse(data) as T;
  } catch (error) {
    console.warn(`Error reading file ${filePath}, returning default fallback:`, error.message);
    if (filePath.endsWith('settings.json')) return defaultSettings as unknown as T;
    if (filePath.endsWith('products.json')) return defaultProducts as unknown as T;
    return [] as unknown as T;
  }
}

function writeJsonFile<T>(filePath: string, data: T): void {
  try {
    fs.writeFileSync(filePath, JSON.stringify(data, null, 2), 'utf8');
  } catch (error) {
    console.error(`Error writing file ${filePath}:`, error);
  }
}

async function startServer() {
  const app = express();
  
  // Set JSON size constraints for picture uploads
  app.use(express.json({ limit: '10mb' }));
  app.use(express.urlencoded({ limit: '10mb', extended: true }));

  // Serve static files from the uploads directory
  app.use('/uploads', express.static(UPLOADS_DIR));

  // === API ENDPOINTS ===

  // 1. Products
  app.get('/api/products', (req, res) => {
    const products = readJsonFile(PRODUCTS_PATH);
    res.json(products);
  });

  app.post('/api/products', (req, res) => {
    const products = req.body;
    writeJsonFile(PRODUCTS_PATH, products);
    res.json({ success: true, message: 'Produtos salvos com sucesso!' });
  });

  // Upload product images
  app.post('/api/upload', (req, res) => {
    const { filename, base64 } = req.body;
    if (!base64) {
      return res.status(400).json({ success: false, message: 'Dados de imagem vazios.' });
    }

    try {
      const matches = base64.match(/^data:([A-Za-z-+\/]+);base64,(.+)$/);
      if (!matches || matches.length !== 3) {
        return res.status(400).json({ success: false, message: 'Formato de imagem inválido.' });
      }

      const fileBuffer = Buffer.from(matches[2], 'base64');
      const mimeType = matches[1];
      const extension = mimeType.split('/')[1] || 'png';
      
      const cleanName = filename ? filename.replace(/[^a-zA-Z0-9.\-_]/g, '_') : 'image';
      const fileBaseName = cleanName.substring(0, cleanName.lastIndexOf('.')) || cleanName;
      
      const cleanFilename = `uploaded_${fileBaseName}_${Date.now()}.${extension}`;
      const filePath = path.join(UPLOADS_DIR, cleanFilename);

      fs.writeFileSync(filePath, fileBuffer);
      const fileUrl = `/uploads/${cleanFilename}`;

      res.json({ success: true, url: fileUrl });
    } catch (err: any) {
      console.error('Error saving uploaded file:', err);
      res.status(500).json({ success: false, message: 'Falha ao salvar imagem.' });
    }
  });

  // 2. Settings (without returning password directly unless requested)
  app.get('/api/settings', (req, res) => {
    const settings = readJsonFile<any>(SETTINGS_PATH);
    // Send public settings (omit password for basic client security, but allow verification)
    const { adminPassword, ...publicSettings } = settings;
    res.json({
      ...publicSettings,
      hasPasswordConfigured: !!adminPassword
    });
  });

  app.post('/api/settings', (req, res) => {
    const newSettings = req.body;
    const currentSettings = readJsonFile<any>(SETTINGS_PATH);

    // Merge settings, keeping the password if she didn't update it
    const updatedSettings = {
      ...currentSettings,
      ...newSettings,
    };

    // If a new password was provided in the update, put it in
    if (newSettings.adminPassword && newSettings.adminPassword.trim() !== "") {
      updatedSettings.adminPassword = newSettings.adminPassword;
    }

    writeJsonFile(SETTINGS_PATH, updatedSettings);
    res.json({ success: true, message: 'Configurações salvas com sucesso!' });
  });

  // Admin login check
  app.post('/api/admin/login', (req, res) => {
    const { password } = req.body;
    const settings = readJsonFile<any>(SETTINGS_PATH);
    if (password === settings.adminPassword) {
      res.json({ success: true, message: 'Acesso autorizado' });
    } else {
      res.status(401).json({ success: false, message: 'Senha incorreta' });
    }
  });

  // 3. Orders
  app.get('/api/orders', (req, res) => {
    const orders = readJsonFile(ORDERS_PATH);
    res.json(orders);
  });

  // Update order status/notes
  app.post('/api/orders/update', (req, res) => {
    const { id, status, adminNotes } = req.body;
    const orders = readJsonFile<any[]>(ORDERS_PATH);
    const index = orders.findIndex(o => o.id === id);

    if (index !== -1) {
      if (status) orders[index].status = status;
      if (adminNotes !== undefined) orders[index].adminNotes = adminNotes;
      writeJsonFile(ORDERS_PATH, orders);
      res.json({ success: true, message: 'Pedido atualizado!', order: orders[index] });
    } else {
      res.status(404).json({ success: false, message: 'Pedido não encontrado' });
    }
  });

  // Submit new order (Client)
  app.post('/api/orders/submit', async (req, res) => {
    const orderData = req.body;
    const orders = readJsonFile<any[]>(ORDERS_PATH);
    const settings = readJsonFile<any>(SETTINGS_PATH);

    // Generate clean sequential order number (e.g. #1001)
    const nextNum = 1000 + orders.length + 1;
    const orderNumber = `#${nextNum}`;

    const newOrder = {
      ...orderData,
      id: `ord_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      orderNumber,
      date: new Date().toISOString(),
      status: 'Pendente'
    };

    // Append to local database
    orders.unshift(newOrder); // Add to the top of the list
    writeJsonFile(ORDERS_PATH, orders);

    // Attempt to invoke the Google Sheets Webhook if configured
    let sheetSynced = false;
    let sheetError = "";

    if (settings.webhookUrl && settings.webhookUrl.trim() !== "") {
      try {
        const formattedItems = newOrder.items
          .map((i: any) => {
            const code = (i.size && i.product?.sizeCodes && i.product.sizeCodes[i.size]) || '';
            return `(${code};${i.quantity})`;
          })
          .join(', ');

        const payload = {
          orderNumber: newOrder.orderNumber,
          clientName: newOrder.clientName,
          clientPhone: newOrder.clientPhone,
          deliveryType: newOrder.deliveryType === 'entrega' ? 'Entrega' : 'Retirada',
          deliveryAddress: newOrder.deliveryAddress || 'N/A',
          observations: newOrder.observations || '',
          items: formattedItems,
          total: Number(newOrder.total),
          dateFormatted: new Date(newOrder.date).toLocaleString('pt-BR', { timeZone: 'America/Sao_Paulo' }),
          status: newOrder.status
        };

        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 10000); // 10 second timeout

        const response = await fetch(settings.webhookUrl, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(payload),
          redirect: 'follow',
          signal: controller.signal,
        });

        clearTimeout(timeoutId);

        if (response.status >= 200 && response.status < 400) {
          sheetSynced = true;
        } else {
          sheetError = `Status return ${response.status}`;
        }
      } catch (err: any) {
        console.error('Failed to sync to Google Sheet Webhook:', err);
        sheetError = err.message || "Erro desconhecido de conexão";
      }
    }

    res.json({
      success: true,
      message: 'Pedido realizado com sucesso!',
      order: newOrder,
      sheetSynced,
      sheetError: sheetError || undefined
    });
  });

  // 4. Vite Frontend integration
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`[Server] running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
