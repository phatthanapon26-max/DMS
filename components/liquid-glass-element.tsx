import { createRoot, type Root } from "react-dom/client";
import { LiquidGlassIcons, LiquidGlassTabBar, type LiquidGlassTabItem } from "./ui/liquid-glass-tab-bar";
import styles from "./liquid-glass.css?inline";

type IconName = keyof typeof LiquidGlassIcons;

class FreshyLiquidTabs extends HTMLElement {
  static observedAttributes = ["current", "items", "aria-label"];
  private reactRoot?: Root;

  connectedCallback() {
    const items = this.readItems();
    if (!items.length || this.reactRoot) return;
    const shadow = this.shadowRoot ?? this.attachShadow({ mode: "open" });
    const style = document.createElement("style");
    style.textContent = styles;
    const mount = document.createElement("div");
    shadow.replaceChildren(style, mount);
    this.reactRoot = createRoot(mount);
    this.renderTabs(items);
  }

  disconnectedCallback() {
    this.reactRoot?.unmount();
    this.reactRoot = undefined;
  }

  attributeChangedCallback() {
    if (this.reactRoot) this.renderTabs(this.readItems());
  }

  private readItems(): LiquidGlassTabItem[] {
    try {
      const entries: Array<[string, string, IconName]> = JSON.parse(this.getAttribute("items") ?? "[]");
      return entries.map(([id, label, icon]) => {
        const Icon = LiquidGlassIcons[icon];
        return { id, label, icon: Icon ? <Icon /> : null };
      });
    } catch {
      return [];
    }
  }

  private renderTabs(items: LiquidGlassTabItem[]) {
    this.reactRoot?.render(
      <LiquidGlassTabBar
        items={items}
        value={this.getAttribute("current") ?? undefined}
        ariaLabel={this.getAttribute("aria-label") ?? undefined}
        onChange={(id) => this.dispatchEvent(new CustomEvent("freshy-tab-change", { detail: id, bubbles: true }))}
      />,
    );
  }
}

if (!customElements.get("freshy-liquid-tabs")) {
  customElements.define("freshy-liquid-tabs", FreshyLiquidTabs);
}
