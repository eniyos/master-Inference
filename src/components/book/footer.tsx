import { SITE_AUTHOR, SITE_NAME } from "@/lib/site";
import { FooterNav } from "./footer-nav";
import { FooterWaveBanner } from "./footer-wave-banner";
import "./footer.css";

export function Footer() {
  return (
    <footer className="book-footer w-full overflow-x-clip bg-background" id="connect">
      <FooterWaveBanner />

      <div className="footer-foreground">
        <div className="mx-auto w-full max-w-5xl px-5">
          <div className="dock-footer">
            <div className="dock-footer-top">
              <span className="dock-companion-title font-serif">
                {SITE_NAME}
              </span>
              <FooterNav />
            </div>

            <p className="dock-byline" data-footer-text>
              Built by{" "}
              <a href={SITE_AUTHOR.websiteUrl} target="_blank" rel="noreferrer">
                eniyos
              </a>
              . An independent companion site, not affiliated with Baseten
            </p>
          </div>
        </div>
      </div>

      <div className="site-foot" id="contact" />
    </footer>
  );
}
