/* PART of new-worker.js. */
      const upstream = await fetch(target, {
        signal: AbortSignal.timeout(10000),
        method: "GET",
        headers: {
          "User-Agent": "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1",
          Accept: "application/json, text/plain, */*",
          "Accept-Language": "en-US,en;q=0.9",
          "Cache-Control": "no-cache",
          Origin: proxyConfig.origin,
          Referer: proxyConfig.referer,
          "x-requested-with": "XMLHttpRequest",
          Cookie: proxyConfig.cookie,
          ...kbl ? { Channel: "WEB", TeamCode: "XX", lang: "ko", "X-Requested-With": "XMLHttpRequest" } : {}
        }
      });
      const data = await upstream.text();
      const contentType = upstream.headers.get("content-type") || "application/json; charset=utf-8";
      if (_ck && upstream.status === 200 && !/"event"\s*:\s*"exception"/.test(data)) {
              let good = false; try { good = Array.isArray(JSON.parse(data).doc); } catch (_e) {}
              if (good) try { await env.BRAIN_BUCKET.put(_ck.key, data, { customMetadata: { at: String(Date.now()), ct: contentType } }); } catch (_e) {}
      }
      return new Response(data, {
        status: upstream.status,
        headers: {
          ...CORS_HEADERS,
          "Content-Type": contentType,
          "X-Sr-Cache": _ck ? "miss" : "bypass"
        }
      });
    } catch (err) {
      return textResponse(String(err?.message || "Proxy fetch failed"), 500);
    }
  }
};
export {
  worker_v3_default as default
};

/* Design: The page is also served by this worker, so the Home Screen app updates without a VPN. */
const APP_MIRROR_ORIGIN = "https://bitplugceo.github.io";
const APP_MIRROR_TYPES = { html: "text/html; charset=utf-8", js: "text/javascript; charset=utf-8", json: "application/json", webmanifest: "application/manifest+json", png: "image/png", jpg: "image/jpeg", jpeg: "image/jpeg", svg: "image/svg+xml", css: "text/css; charset=utf-8" };
