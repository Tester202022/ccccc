/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { X, Copy, Check, ExternalLink } from 'lucide-react';

interface TutorialModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function TutorialModal({ isOpen, onClose }: TutorialModalProps) {
  const [copied, setCopied] = useState(false);

  if (!isOpen) return null;

  const scriptCode = `function doGet(e) {
  return ContentService.createTextOutput(JSON.stringify({ 
    "status": "online", 
    "message": "O script de integração com a planilha está ONLINE e pronto para receber pedidos!" 
  })).setMimeType(ContentService.MimeType.JSON);
}

function doPost(e) {
  try {
    var jsonString = e.postData.contents;
    var data = JSON.parse(jsonString);
    
    var sheet = SpreadsheetApp.getActiveSpreadsheet().getActiveSheet();
    
    // Se a planilha estiver vazia, cria os cabeçalhos das colunas
    if (sheet.getLastRow() === 0) {
      sheet.appendRow([
        "Pedido #",
        "Nome do Cliente",
        "Telefone/Contato",
        "Tipo de Entrega",
        "Endereço de Entrega",
        "Itens Solicitados",
        "Valor Total (R$)",
        "Data e Hora",
        "Observações",
        "Status"
      ]);
      
      // Formata a linha de cabeçalho (Negrito)
      sheet.getRange("A1:J1").setFontWeight("bold").setBackground("#f3f4f6");
    }
    
    // Adiciona uma nova linha com os dados do pedido
    sheet.appendRow([
      data.orderNumber,
      data.clientName,
      data.clientPhone,
      data.deliveryType,
      data.deliveryAddress,
      data.items,
      data.total,
      data.dateFormatted,
      data.observations,
      data.status
    ]);
    
    return ContentService.createTextOutput(JSON.stringify({ "status": "success", "message": "Pedido inserido com sucesso!" }))
      .setMimeType(ContentService.MimeType.JSON);
      
  } catch (error) {
    return ContentService.createTextOutput(JSON.stringify({ "status": "error", "message": error.toString() }))
      .setMimeType(ContentService.MimeType.JSON);
  }
}`;

  const copyToClipboard = () => {
    navigator.clipboard.writeText(scriptCode);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 z-50 overflow-y-auto">
      <div className="bg-white rounded-2xl max-w-2xl w-full shadow-2xl relative flex flex-col max-h-[90vh]">
        
        {/* Header */}
        <div className="p-6 border-b border-gray-100 flex items-center justify-between">
          <div>
            <h3 className="text-xl font-bold text-gray-900 font-sans">Como integrar seu Formulário ao Google Sheets</h3>
            <p className="text-sm text-gray-500 mt-1">Siga estes 5 passos simples para receber novos pedidos diretamente na sua planilha online</p>
          </div>
          <button 
            onClick={onClose}
            className="p-1 px-1.5 rounded-lg hover:bg-gray-100 text-gray-400 hover:text-gray-600 transition-colors"
          >
            <X className="w-6 h-6" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 overflow-y-auto space-y-6 text-sm leading-relaxed text-gray-700">
          
          {/* Step 1 */}
          <div className="flex gap-4">
            <span className="flex-none w-8 h-8 rounded-full bg-emerald-100 text-emerald-700 font-bold flex items-center justify-center font-sans">1</span>
            <div className="space-y-1">
              <h4 className="font-semibold text-gray-900 text-base">Crie sua Planilha Google</h4>
              <p>Acesse o <a href="https://sheets.google.com" target="_blank" rel="noreferrer" className="text-emerald-600 font-medium inline-flex items-center gap-0.5 hover:underline">Google Planilhas <ExternalLink className="w-3 h-3" /></a> e crie uma planilha em branco. Dica: dê um nome a ela como <em>"Pedidos Recebidos"</em>.</p>
            </div>
          </div>

          {/* Step 2 */}
          <div className="flex gap-4">
            <span className="flex-none w-8 h-8 rounded-full bg-emerald-100 text-emerald-700 font-bold flex items-center justify-center font-sans">2</span>
            <div className="space-y-1 w-full">
              <h4 className="font-semibold text-gray-900 text-base">Abra o Apps Script</h4>
              <p>No menu superior da sua planilha criada, clique em <strong>Extensões</strong> e depois em <strong>Apps Script</strong>. Uma nova guia com uma tela de programação será aberta.</p>
            </div>
          </div>

          {/* Step 3 */}
          <div className="flex gap-4">
            <span className="flex-none w-8 h-8 rounded-full bg-emerald-100 text-emerald-700 font-bold flex items-center justify-center font-sans">3</span>
            <div className="space-y-2 w-full">
              <h4 className="font-semibold text-gray-900 text-base">Cole o Código e Salve</h4>
              <p>Apague qualquer código que estiver na tela e cole o código abaixo:</p>
              
              <div className="relative mt-2">
                <pre className="p-4 bg-gray-900 text-gray-100 text-xs font-mono rounded-xl overflow-x-auto max-h-56">
                  {scriptCode}
                </pre>
                <button
                  type="button"
                  onClick={copyToClipboard}
                  className="absolute right-3 top-3 px-3 py-1.5 bg-gray-800 hover:bg-gray-700 active:bg-gray-600 rounded-lg text-xs font-medium text-emerald-400 border border-gray-700 flex items-center gap-1 transition-colors"
                >
                  {copied ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-400" />
                      Copiado!
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      Copiar Código
                    </>
                  )}
                </button>
              </div>
              <p className="text-xs text-gray-500 mt-1">Clique no ícone de <strong>Salvar (um disquete)</strong> no painel superior do Google Apps Script.</p>
            </div>
          </div>

          {/* Step 4 */}
          <div className="flex gap-4">
            <span className="flex-none w-8 h-8 rounded-full bg-emerald-100 text-emerald-700 font-bold flex items-center justify-center font-sans">4</span>
            <div className="space-y-1">
              <h4 className="font-semibold text-gray-900 text-base">Implante como App da Web</h4>
              <p>No canto superior direito, clique em <strong>Implantar</strong> &gt; <strong>Nova implantação</strong>:</p>
              <ul className="list-disc pl-5 mt-1 space-y-1">
                <li>Clique na engrenagem no canto esquerdo e selecione <strong>App da Web</strong>.</li>
                <li><strong>Executar como:</strong> Selecione seu e-mail do Google (<em>"Eu"</em>).</li>
                <li><strong>Quem tem acesso:</strong> Selecione <strong className="text-amber-600">Qualquer pessoa</strong>. <em>(Isso é obrigatório para que o sistema consiga inserir os pedidos sem exigir login!)</em>.</li>
                <li>Clique no botão azul <strong>Implantar</strong> no rodapé.</li>
                <li>O Google solicitará autorização. Clique em "Autorizar acesso", selecione seu e-mail e prossiga (se aparecer aviso de segurança, clique em "Avançado" e "Ir para Projeto Sem Nome").</li>
              </ul>
            </div>
          </div>

          {/* Step 5 */}
          <div className="flex gap-4">
            <span className="flex-none w-8 h-8 rounded-full bg-emerald-100 text-emerald-700 font-bold flex items-center justify-center font-sans">5</span>
            <div className="space-y-1">
              <h4 className="font-semibold text-gray-900 text-base">Copie a URL da Implantação</h4>
              <p>Após implantar, a tela exibirá uma <strong>URL do aplicativo da Web</strong>. Copie essa URL longa e cole-a no campo abaixo em "Configurações da Planilha" do seu Painel de Administrador.</p>
            </div>
          </div>

        </div>

        {/* Footer */}
        <div className="p-6 border-t border-gray-100 bg-gray-50 rounded-b-2xl flex justify-end">
          <button
            onClick={onClose}
            className="px-5 py-2.5 bg-gray-950 text-white font-medium hover:bg-gray-800 transition-colors rounded-xl"
          >
            Entendi, vou configurar
          </button>
        </div>

      </div>
    </div>
  );
}
