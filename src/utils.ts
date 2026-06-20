/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Product } from './types';

/**
 * Retorna uma imagem profissional e atraente baseada no nome e categoria do produto de sacolas e embalagens.
 * Isso garante que todos os itens tenham um apelo visual excelente para impulsionar as vendas de papelaria e embalagens.
 */
export const getProductFallbackImage = (product: Partial<Product>): string => {
  if (product.imageUrl && product.imageUrl.trim() !== '') {
    return product.imageUrl;
  }
  
  const nameLower = (product.name || '').toLowerCase();
  const catLower = (product.category || '').toLowerCase();

  // Mapeamentos específicos por Palavra-Chave de embalagens e sacolas:
  if (nameLower.includes('kraft') || nameLower.includes('pardo') || nameLower.includes('papel pardo')) {
    return 'https://images.unsplash.com/photo-1544816155-12df9643f363?auto=format&fit=crop&w=500&q=80'; // Sacolas kraft sustentáveis de papel rústico
  }
  if (nameLower.includes('presente') || nameLower.includes('laço') || nameLower.includes('luxo') || nameLower.includes('brilho')) {
    return 'https://images.unsplash.com/photo-1549465220-1a8b9238cd48?auto=format&fit=crop&w=500&q=80'; // Embalagens de presente luxuosas com fitas
  }
  if (nameLower.includes('plástica') || nameLower.includes('plastica') || nameLower.includes('alça') || nameLower.includes('camiseta')) {
    return 'https://images.unsplash.com/photo-1585776245991-cf89dd7fc73a?auto=format&fit=crop&w=500&q=80'; // Sacolas plásticas coloridas e resistentes de alta densidade
  }
  if (nameLower.includes('tecido') || nameLower.includes('ecobag') || nameLower.includes('algodão') || nameLower.includes('algodao') || nameLower.includes('pano')) {
    return 'https://images.unsplash.com/photo-1531224242761-7598fb9015ab?auto=format&fit=crop&w=500&q=80'; // Bolsas e sacolas ecológicas de algodão cru
  }
  if (nameLower.includes('caixa') || nameLower.includes('box') || nameLower.includes('papelão') || nameLower.includes('papelao')) {
    return 'https://images.unsplash.com/photo-1512909006721-3d6018887383?auto=format&fit=crop&w=500&q=80'; // Caixas elegantes montadas para ecommerce e correios
  }
  if (nameLower.includes('personalizada') || nameLower.includes('personalizado') || nameLower.includes('sua marca') || nameLower.includes('custom')) {
    return 'https://images.unsplash.com/photo-1624300627198-d1a19614ce42?auto=format&fit=crop&w=500&q=80'; // Embalagens com impressões personalizadas
  }

  // Fallbacks amplos pela Categoria:
  if (catLower.includes('papel') || catLower.includes('kraft') || catLower.includes('cartão') || catLower.includes('cartao')) {
    return 'https://images.unsplash.com/photo-1544816155-12df9643f363?auto=format&fit=crop&w=500&q=80'; // Sacola de papel
  }
  if (catLower.includes('plástic') || catLower.includes('plastic') || catLower.includes('delivery')) {
    return 'https://images.unsplash.com/photo-1585776245991-cf89dd7fc73a?auto=format&fit=crop&w=500&q=80'; // Sacola plástica
  }
  if (catLower.includes('caixa') || catLower.includes('papelão') || catLower.includes('embalagem') || catLower.includes('embalagens')) {
    return 'https://images.unsplash.com/photo-1530587191325-3db32d826c18?auto=format&fit=crop&w=500&q=80'; // Embalagens variadas
  }
  
  // Fallback universal de alta qualidade (Sacola kraft com raminho decorativo)
  return 'https://images.unsplash.com/photo-1544816155-12df9643f363?auto=format&fit=crop&w=500&q=80';
};

/**
 * Returns a list of up to 5 beautiful, distinct Unsplash photos relevant to the product.
 * Supports swiping / pagination per product.
 */
export const getProductImageList = (product: Partial<Product>): string[] => {
  const images: string[] = [];
  
  // Check if standard imageUrl is defined and not empty
  if (product.imageUrl && product.imageUrl.trim() !== '') {
    // Allows comma-separated URLs or single URL
    const customUrls = product.imageUrl.split(',').map(url => url.trim()).filter(url => url !== '');
    images.push(...customUrls);
  }

  const nameLower = (product.name || '').toLowerCase();
  const catLower = (product.category || '').toLowerCase();

  let categoryFallbacks: string[] = [];

  if (nameLower.includes('kraft') || nameLower.includes('pardo') || nameLower.includes('papel pardo') || catLower.includes('papel') || catLower.includes('kraft')) {
    categoryFallbacks = [
      'https://images.unsplash.com/photo-1544816155-12df9643f363?auto=format&fit=crop&w=600&q=80', // Sacolas kraft com rami
      'https://images.unsplash.com/photo-1607344645866-009c320c5ab8?auto=format&fit=crop&w=600&q=80', // Sacolas pardo comerciais
      'https://images.unsplash.com/photo-1589363412918-0f04e0e49ca3?auto=format&fit=crop&w=600&q=80', // Sacolas kraft flatlay
      'https://images.unsplash.com/photo-1528459801416-a9e53bbf4e17?auto=format&fit=crop&w=600&q=80', // Detalhes de papel
      'https://images.unsplash.com/photo-1507914464562-6ff4ac29692f?auto=format&fit=crop&w=600&q=80'  // Sacolas em boutique
    ];
  } else if (nameLower.includes('plástica') || nameLower.includes('plastica') || nameLower.includes('alça') || nameLower.includes('camiseta') || catLower.includes('plástic') || catLower.includes('plastic')) {
    categoryFallbacks = [
      'https://images.unsplash.com/photo-1585776245991-cf89dd7fc73a?auto=format&fit=crop&w=600&q=80', // Sacola plásicas coloridas
      'https://images.unsplash.com/photo-1618220179428-22790b461013?auto=format&fit=crop&w=600&q=80', // Sacolas premium
      'https://images.unsplash.com/photo-1595079676339-1534801ad6cf?auto=format&fit=crop&w=600&q=80', // Sacolas organizadas
      'https://images.unsplash.com/photo-1566150905458-1bf1fc15a490?auto=format&fit=crop&w=600&q=80', // Designer shopping setup
      'https://images.unsplash.com/photo-1522335789203-aabd1fc54bc9?auto=format&fit=crop&w=600&q=80'  // Boutique style
    ];
  } else if (nameLower.includes('caixa') || nameLower.includes('box') || nameLower.includes('papelão') || nameLower.includes('papelao') || catLower.includes('caixa') || catLower.includes('papelão')) {
    categoryFallbacks = [
      'https://images.unsplash.com/photo-1512909006721-3d6018887383?auto=format&fit=crop&w=600&q=80', // Caixa elegantes
      'https://images.unsplash.com/photo-1530587191325-3db32d826c18?auto=format&fit=crop&w=600&q=80', // Caixa papelão box
      'https://images.unsplash.com/photo-1589939705384-5185137a7f0f?auto=format&fit=crop&w=600&q=80', // Minimal box
      'https://images.unsplash.com/photo-1595079676339-1534801ad6cf?auto=format&fit=crop&w=600&q=80', // Diverse packaging
      'https://images.unsplash.com/photo-1607344645866-009c320c5ab8?auto=format&fit=crop&w=600&q=80'  // Stack of boxes
    ];
  } else if (nameLower.includes('personalizada') || nameLower.includes('personalizado') || nameLower.includes('sua marca') || nameLower.includes('custom') || catLower.includes('personalizada') || catLower.includes('personalizados')) {
    categoryFallbacks = [
      'https://images.unsplash.com/photo-1624300627198-d1a19614ce42?auto=format&fit=crop&w=600&q=80', // Corporate style customizable
      'https://images.unsplash.com/photo-1531224242761-7598fb9015ab?auto=format&fit=crop&w=600&q=80', // Cotton eco bags custom
      'https://images.unsplash.com/photo-1544816155-12df9643f363?auto=format&fit=crop&w=600&q=80', // Custom branding tag
      'https://images.unsplash.com/photo-1507914464562-6ff4ac29692f?auto=format&fit=crop&w=600&q=80', // Branded bags stacked
      'https://images.unsplash.com/photo-1549465220-1a8b9238cd48?auto=format&fit=crop&w=600&q=80'  // Gift logo branding
    ];
  } else {
    // Default universal packaging fallbacks
    categoryFallbacks = [
      'https://images.unsplash.com/photo-1544816155-12df9643f363?auto=format&fit=crop&w=600&q=80',
      'https://images.unsplash.com/photo-1607344645866-009c320c5ab8?auto=format&fit=crop&w=600&q=80',
      'https://images.unsplash.com/photo-1530587191325-3db32d826c18?auto=format&fit=crop&w=600&q=80',
      'https://images.unsplash.com/photo-1585776245991-cf89dd7fc73a?auto=format&fit=crop&w=600&q=80',
      'https://images.unsplash.com/photo-1531224242761-7598fb9015ab?auto=format&fit=crop&w=600&q=80'
    ];
  }

  // Combine lists safely
  const combined = [...images];
  for (const fallback of categoryFallbacks) {
    if (combined.length >= 5) break;
    if (!combined.includes(fallback)) {
      combined.push(fallback);
    }
  }

  return combined.slice(0, 5);
};
