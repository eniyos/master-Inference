import { SITE_AUTHOR, SITE_NAME } from "@/lib/site";
import { FooterWaveBanner } from "./footer-wave-banner";
import "./footer.css";

export function Footer() {
  return (
    <footer className="book-footer w-full overflow-x-clip bg-background" id="connect">
      <FooterWaveBanner />

      <div className="footer-foreground w-full px-5 sm:px-6">
        <div className="dock-footer">
          <div className="dock-footer-top">
            <div className="dock-footer-left">
              <span className="dock-companion-title font-serif">
                {SITE_NAME}
              </span>
              <div className="dock-actions">
                <a
                  className="dock-link"
                  href={SITE_AUTHOR.sponsorUrl}
                  target="_blank"
                  rel="noreferrer"
                >
                  Sponsor
                </a>
                <a
                  className="dock-link"
                  href={SITE_AUTHOR.repoUrl}
                  target="_blank"
                  rel="noreferrer"
                >
                  Code
                </a>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="site-foot" id="contact" />
    </footer>
  );
}
