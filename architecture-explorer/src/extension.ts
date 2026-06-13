import * as vscode from 'vscode';
import * as path from 'path';
import * as fs from 'fs';

export function activate(context: vscode.ExtensionContext) {
  const provider = new ArchitectureExplorerProvider(context.extensionUri);

  context.subscriptions.push(
    vscode.window.registerWebviewViewProvider(ArchitectureExplorerProvider.viewType, provider)
  );

  // File Decoration Provider for Risk Indicators
  const decorationProvider = new ArchitectureDecorationProvider();
  context.subscriptions.push(
    vscode.window.registerFileDecorationProvider(decorationProvider)
  );
}

class ArchitectureExplorerProvider implements vscode.WebviewViewProvider {
  public static readonly viewType = 'architecture-explorer';
  private _view?: vscode.WebviewView;

  constructor(private readonly _extensionUri: vscode.Uri) {}

  public resolveWebviewView(
    webviewView: vscode.WebviewView,
    context: vscode.WebviewViewResolveContext,
    _token: vscode.CancellationToken,
  ) {
    this._view = webviewView;

    webviewView.webview.options = {
      enableScripts: true,
      localResourceRoots: [this._extensionUri]
    };

    webviewView.webview.html = this._getHtmlForWebview(webviewView.webview);

    webviewView.webview.onDidReceiveMessage(data => {
      switch (data.type) {
        case 'openFile':
          {
            const filePath = data.path;
            const workspaceFolders = vscode.workspace.workspaceFolders;
            if (workspaceFolders) {
              const fullPath = path.join(workspaceFolders[0].uri.fsPath, filePath);
              vscode.workspace.openTextDocument(fullPath).then(doc => {
                vscode.window.showTextDocument(doc);
              });
            }
          }
          break;
        case 'requestData':
          {
            this._sendArchitectureData();
          }
          break;
      }
    });
    
    // Send data initially
    this._sendArchitectureData();

    // Setup active editor listener
    vscode.window.onDidChangeActiveTextEditor(editor => {
        if (editor && this._view) {
            const fileName = path.basename(editor.document.fileName);
            this._view.webview.postMessage({ type: 'activeFileChanged', file: fileName });
        }
    });
  }

  private _sendArchitectureData() {
    if (!this._view) { return; }
    const workspaceFolders = vscode.workspace.workspaceFolders;
    if (workspaceFolders) {
        const jsonPath = path.join(workspaceFolders[0].uri.fsPath, 'architecture.json');
        if (fs.existsSync(jsonPath)) {
            const data = fs.readFileSync(jsonPath, 'utf8');
            try {
                const parsed = JSON.parse(data);
                this._view.webview.postMessage({ type: 'architectureData', data: parsed });
            } catch (e) {
                console.error("Failed to parse architecture.json", e);
            }
        }
    }
  }

  private _getHtmlForWebview(webview: vscode.Webview) {
    const scriptUri = webview.asWebviewUri(vscode.Uri.joinPath(this._extensionUri, 'webview-ui', 'dist', 'assets', 'index.js'));
    const styleUri = webview.asWebviewUri(vscode.Uri.joinPath(this._extensionUri, 'webview-ui', 'dist', 'assets', 'index.css'));
    return `<!DOCTYPE html>
      <html lang="en">
      <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src ${webview.cspSource} 'unsafe-inline'; script-src ${webview.cspSource} 'unsafe-inline' 'unsafe-eval'; connect-src ${webview.cspSource}; font-src ${webview.cspSource};">
        <title>Architecture Explorer</title>
        <script type="module" src="${scriptUri}"></script>
        <link rel="stylesheet" href="${styleUri}">
      </head>
      <body>
        <div id="root"></div>
      </body>
      </html>`;
  }
}

class ArchitectureDecorationProvider implements vscode.FileDecorationProvider {
    private _onDidChangeFileDecorations: vscode.EventEmitter<vscode.Uri | vscode.Uri[]> = new vscode.EventEmitter<vscode.Uri | vscode.Uri[]>();
    readonly onDidChangeFileDecorations: vscode.Event<vscode.Uri | vscode.Uri[]> = this._onDidChangeFileDecorations.event;

    private heatmap: any = {};

    constructor() {
        this.loadHeatmap();
    }

    private loadHeatmap() {
        const workspaceFolders = vscode.workspace.workspaceFolders;
        if (workspaceFolders) {
            const jsonPath = path.join(workspaceFolders[0].uri.fsPath, 'architecture.json');
            if (fs.existsSync(jsonPath)) {
                try {
                    const data = fs.readFileSync(jsonPath, 'utf8');
                    const parsed = JSON.parse(data);
                    if (parsed.heatmap) {
                        this.heatmap = parsed.heatmap;
                    }
                } catch (e) {
                    console.error("Failed to parse architecture.json", e);
                }
            }
        }
    }

    provideFileDecoration(uri: vscode.Uri, token: vscode.CancellationToken): vscode.ProviderResult<vscode.FileDecoration> {
        const fileName = path.basename(uri.fsPath);
        const score = this.heatmap[fileName];
        
        if (score !== undefined) {
            if (score > 80) {
                return new vscode.FileDecoration("🔴", "Critical Risk");
            } else if (score > 60) {
                return new vscode.FileDecoration("🟠", "High Risk");
            } else if (score > 30) {
                return new vscode.FileDecoration("🟡", "Medium Risk");
            } else {
                return new vscode.FileDecoration("🟢", "Safe");
            }
        }
        return undefined;
    }
}
