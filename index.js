const siyuan = require("siyuan");
const { shell } = require("electron");
const path = require("path");
const fs = require("fs");

module.exports = class extends siyuan.Plugin {
  onload() {
    console.log("PLUGIN OPEN-FOLDER CARREGADO");

    this.addCommand({
      langKey: "openFolder",
      label: "Open Folder",
      callback: async () => {
        try {
          // MÉTODO 1: Tentar obter do protyle ativo (tab atual)
          let docId = null;
          
          // Procura o editor ativo (protyle que está visível e tem foco ou é o atual)
          const activeProtyle = document.querySelector(".protyle:not(.fn__none) .protyle-wysiwyg") || 
                               document.querySelector(".layout__wnd--active .protyle-wysiwyg") ||
                               document.querySelector(".protyle-wysiwyg[data-doc-id]");
          
          if (activeProtyle) {
            // Tenta pegar do atributo data-doc-id do próprio editor
            docId = activeProtyle.getAttribute("data-doc-id");
            
            // Se não tiver, tenta pegar do primeiro bloco
            if (!docId) {
              const firstBlock = activeProtyle.querySelector("[data-node-id]");
              docId = firstBlock?.getAttribute("data-node-id");
            }
          }

          // MÉTODO 2: Se não encontrou, tenta pegar da URL/Hash
          if (!docId) {
            const hash = window.location.hash;
            const match = hash.match(/id=([a-zA-Z0-9-]+)/);
            if (match) {
              docId = match[1];
            }
          }

          // MÉTODO 3: Tentar pegar do título da aba ativa
          if (!docId) {
            const activeTab = document.querySelector(".item--focus[data-id]") || 
                             document.querySelector(".layout-tab-bar .item--focus");
            if (activeTab) {
              docId = activeTab.getAttribute("data-id");
            }
          }

          if (!docId) {
            this.showMessage("Nenhuma nota ativa encontrada");
            console.log("DEBUG: Não foi possível identificar o documento ativo");
            return;
          }

          console.log("Doc ID encontrado:", docId);

          // Obtém o caminho físico do arquivo
          const res = await fetch("/api/filetree/getPathByID", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ id: docId }),
          });

          const data = await res.json();

          if (!data?.data?.path) {
            this.showMessage("Caminho não encontrado");
            console.error("Resposta da API:", data);
            return;
          }

          const relativePath = data.data.path;
          const notebookId = data.data.notebook;
          const workspace = window.siyuan.config.system.workspaceDir;
          const fullPath = path.join(workspace, "data", notebookId, relativePath);

          console.log("Notebook:", notebookId);
          console.log("Relative path:", relativePath);
          console.log("Full path:", fullPath);

          if (!fs.existsSync(fullPath)) {
            this.showMessage("Arquivo não encontrado: " + fullPath);
            return;
          }

          shell.showItemInFolder(fullPath);
          this.showMessage("Pasta aberta: " + path.basename(path.dirname(fullPath)));

        } catch (e) {
          console.error("Erro:", e);
          this.showMessage("Erro ao abrir pasta: " + e.message);
        }
      },
    });
  }
};
