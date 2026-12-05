import { createRoot, type Root } from "react-dom/client";
import LiquidGlassBreadcrumb, { type BreadcrumbItem } from "./ui/liquid-glass-breadcrumb";
import styles from "./liquid-glass-breadcrumb.css?inline";

class FreshyLiquidBreadcrumb extends HTMLElement {
  private reactRoot?: Root;

  connectedCallback() {
    if (this.reactRoot) return;

    // The original navigation remains usable if the React bundle cannot load.
    const navigation = this.querySelector("nav");
    if (!navigation) return;
    const items = Array.from(navigation.querySelectorAll("ol > li"), (item): BreadcrumbItem => ({
      label: item.textContent?.trim() ?? "",
      href: item.querySelector("a")?.getAttribute("href") ?? undefined,
    }));
    if (!items.length) return;

    const shadow = this.shadowRoot ?? this.attachShadow({ mode: "open" });
    const style = document.createElement("style");
    const mount = document.createElement("div");
    style.textContent = styles;
    shadow.replaceChildren(style, mount);
    this.reactRoot = createRoot(mount);
    this.reactRoot.render(
      <LiquidGlassBreadcrumb
        items={items}
        ariaLabel={navigation.getAttribute("aria-label") ?? undefined}
      />,
    );
  }

  disconnectedCallback() {
    this.reactRoot?.unmount();
    this.reactRoot = undefined;
  }
}

if (!customElements.get("freshy-liquid-breadcrumb")) {
  customElements.define("freshy-liquid-breadcrumb", FreshyLiquidBreadcrumb);
}
