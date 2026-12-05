import { useState } from "react";
import { createRoot } from "react-dom/client";
import { Droplet, FolderOpen, Moon, Sun } from "lucide-react";
import LiquidGlassBreadcrumb from "@/components/ui/liquid-glass-breadcrumb";
import "../../liquid-glass-breadcrumb.css";
import "./demo.css";

export default function LiquidGlassBreadcrumbDemo() {
  const [dark, setDark] = useState(false);

  return (
    <div className={dark ? "demo dark" : "demo"}>
      <div className="demo-shell">
        <header className="demo-header">
          <a className="demo-brand" href="/">
            <Droplet aria-hidden="true" size={21} />
            Freshy Water
          </a>
          <button
            className="demo-theme"
            type="button"
            aria-label={dark ? "เปิดโหมดสว่าง" : "เปิดโหมดมืด"}
            onClick={() => setDark(!dark)}
          >
            {dark ? <Sun size={19} aria-hidden="true" /> : <Moon size={19} aria-hidden="true" />}
          </button>
        </header>
        <main className="demo-card">
          <LiquidGlassBreadcrumb
            ariaLabel="เส้นทางนำทาง"
            items={[
              { label: "คลังเอกสาร", href: "/" },
              { label: "ทะเบียนทรัพย์สิน", href: "/asset-register", icon: <FolderOpen size={14} /> },
              { label: "ตัวอย่าง" },
            ]}
          />
          <div className="demo-heading">
            <h1>เอกสารทะเบียนทรัพย์สิน</h1>
            <p>เลือกเส้นทางด้านบนเพื่อกลับไปยังคลังเอกสารหรือทะเบียนทรัพย์สิน</p>
          </div>
          <a className="demo-credit" href="https://unsplash.com/photos/rLGN3WLGTKU">
            ภาพโดย Tomi Saputra / Unsplash
          </a>
        </main>
      </div>
    </div>
  );
}

createRoot(document.getElementById("root")!).render(<LiquidGlassBreadcrumbDemo />);
