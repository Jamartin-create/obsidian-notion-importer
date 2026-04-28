export const requestUrl = jest.fn();
export const normalizePath = (p: string) => p;

export class Plugin {
  app: any = {
    vault: {
      getFiles: () => [],
      read: jest.fn(),
      create: jest.fn(),
      modify: jest.fn(),
      createFolder: jest.fn(),
      adapter: { exists: jest.fn() },
    },
  };
}

export class TFile {
  path = '';
  extension = '';
  basename = '';
}

export class ItemView {
  contentEl: any = { empty: jest.fn(), createEl: jest.fn() };
}

export class Modal {
  contentEl: any = { empty: jest.fn() };
  open = jest.fn();
  close = jest.fn();
}

export class PluginSettingTab {}

export class Setting {
  setName() { return this; }
  setDesc() { return this; }
  addText(cb: (t: any) => any) {
    const chain = {
      setPlaceholder: () => chain,
      setValue: () => chain,
      onChange: () => chain,
      inputEl: document.createElement('input'),
    };
    cb(chain);
    return this;
  }
  addButton(cb: (b: any) => any) {
    const chain = {
      setButtonText: () => chain,
      onClick: () => chain,
    };
    cb(chain);
    return this;
  }
}

export class Notice {
  constructor(_msg: string) {}
}

export const MarkdownRenderer = { renderMarkdown: jest.fn() };
