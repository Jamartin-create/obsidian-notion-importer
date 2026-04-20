export const requestUrl = jest.fn();
export const normalizePath = (p: string) => p;
export class Plugin { app: any = { vault: { getFiles: () => [], read: jest.fn(), create: jest.fn(), modify: jest.fn(), createFolder: jest.fn(), adapter: { exists: jest.fn() } } }; }
export class ItemView { contentEl: any = { empty: jest.fn(), createEl: jest.fn() }; }
export class Modal { contentEl: any = { empty: jest.fn() }; open = jest.fn(); close = jest.fn(); }
export class PluginSettingTab {}
export class Setting {
  setName() { return this; }
  setDesc() { return this; }
  addText(cb: (t: any) => any) { cb({ setPlaceholder: () => ({ setValue: () => ({ onChange: () => ({}) }) }) }); return this; }
  addButton(cb: (b: any) => any) { cb({ setButtonText: () => ({ onClick: () => ({}) }) }); return this; }
}
export class Notice { constructor(_msg: string) {} }
export const MarkdownRenderer = { renderMarkdown: jest.fn() };
