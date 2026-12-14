import { SITE_AUTHOR, SITE_NAME } from "@/lib/site";
import "./footer.css";

export function Footer() {
  return (
    <footer className="w-full overflow-x-clip bg-background" id="connect">
      <div className="w-full px-5 sm:px-6">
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

      <div className="site-foot" id="contact">
        <div className="footer-hero">
          <picture>
            <source
              type="image/webp"
              srcSet="/assets/footer-1085.webp 1085w, /assets/footer-1600.webp 1600w, /assets/footer-2170.webp 2115w"
              sizes="100vw"
            />
            <img
              src="/assets/footer-2170.webp"
              srcSet="/assets/footer-1085.webp 1085w, /assets/footer-1600.webp 1600w, /assets/footer-2170.webp 2115w"
              sizes="100vw"
              alt="Illustration of the Golden Gate Bridge"
              width={2115}
              height={744}
              loading="lazy"
              decoding="async"
            />
          </picture>
        </div>
      </div>
    </footer>
  );
}
