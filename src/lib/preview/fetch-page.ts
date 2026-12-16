import { lookup as resolve } from "node:dns/promises";
import http from "node:http";
import https from "node:https";
import { isIP, type LookupFunction } from "node:net";
import { pipeline } from "node:stream";
import zlib from "node:zlib";
import { isPublicAddress } from "./address";

// Fetching a page someone else chose. Members can post any address, so
// each step here is a way the server could otherwise be pointed at itself
// or its own network (OWASP's SSRF Prevention Cheat Sheet has the reasons).

const TIMEOUT = 5000;
const MAX_BYTES = 1024 * 1024;
const MAX_REDIRECTS = 3;

// What the server's log says about each address: that it was refused, and
// why, before any connection was made; or that it was fetched. Only the
// host is written down, since the rest may be from a private channel.
function note(what: string, host: string) {
  console.info(`[preview] ${what}: ${host}`);
}

// Only the web, on its standard ports, with no sign-in in the address.
function allowed(url: URL) {
  return (
    (url.protocol === "http:" || url.protocol === "https:") &&
    url.port === "" &&
    url.username === "" &&
    url.password === ""
  );
}

// Resolves a name and refuses it unless every address it has is public.
// The connection is then made to these addresses, not to the name again,
// so the name can't answer differently the second time.
const publicLookup: LookupFunction = (hostname, options, callback) => {
  resolve(hostname, { all: true }).then(
    (found) => {
      if (!found.length || !found.every((a) => isPublicAddress(a.address))) {
        note("refused, resolves to a private address", hostname);
        return callback(new Error("Not a public address"), "", 0);
      }
      if (options.all) callback(null, found);
      else callback(null, found[0].address, found[0].family);
    },
    (error) => callback(error, "", 0),
  );
};

type Answer =
  { redirect: string } | { html: Buffer; charset: string | null } | null;

function request(url: URL, signal: AbortSignal) {
  return new Promise<Answer>((done, fail) => {
    // An address that's already numbers never gets looked up: check it
    // here. (An IPv6 one comes with its brackets on.)
    const host = url.hostname.replace(/^\[|\]$/g, "");
    if (isIP(host) && !isPublicAddress(host)) {
      note("refused, a private address", host);
      return fail(new Error("Not a public address"));
    }
    note("fetching", host);

    const send = url.protocol === "https:" ? https.request : http.request;
    const outgoing = send(
      url,
      {
        method: "GET",
        lookup: publicLookup,
        signal,
        // A connection per page: none is kept open to be reused.
        agent: false,
        headers: {
          accept: "text/html,application/xhtml+xml;q=0.9",
          "accept-encoding": "gzip, br",
          "accept-language": "en",
          "user-agent": "Mozilla/5.0 (compatible; LinkPreview/1.0)",
        },
      },
      (response) => {
        const status = response.statusCode ?? 0;
        const stop = (answer: Answer) => {
          response.destroy();
          done(answer);
        };

        const { location } = response.headers;
        if (status >= 300 && status < 400 && location)
          return stop({ redirect: location });

        const [type, ...parameters] = (response.headers["content-type"] ?? "")
          .toLowerCase()
          .split(";")
          .map((part) => part.trim());
        if (status < 200 || status >= 300 || type !== "text/html")
          return stop(null);
        const charset =
          parameters
            .find((p) => p.startsWith("charset="))
            ?.slice(8)
            .replace(/"/g, "") ?? null;

        const encoding = response.headers["content-encoding"];
        const unpack =
          encoding === "gzip" || encoding === "x-gzip"
            ? zlib.createGunzip()
            : encoding === "br"
              ? zlib.createBrotliDecompress()
              : encoding === "deflate"
                ? zlib.createInflate()
                : null;
        const body = unpack ? pipeline(response, unpack, () => {}) : response;

        // The first megabyte is plenty: what a preview needs is in the
        // head. Counted after unpacking, so a small download that unpacks
        // to something enormous stops here too.
        const chunks: Buffer[] = [];
        let size = 0;
        const finish = () => {
          body.destroy();
          stop({ html: Buffer.concat(chunks).subarray(0, MAX_BYTES), charset });
        };
        body.on("data", (chunk: Buffer) => {
          chunks.push(chunk);
          size += chunk.length;
          if (size >= MAX_BYTES) finish();
        });
        body.on("end", finish);
        // Cut off part-way: what arrived may still have the head in it.
        body.on("error", () =>
          size > 0 ? finish() : fail(new Error("Unreadable")),
        );
      },
    );
    outgoing.on("error", fail);
    outgoing.end();
  });
}

// The HTML at a public web address and where it ended up, or null when
// there's nothing to read: refused, too slow, not a page.
export async function fetchPage(
  address: string,
): Promise<{ url: URL; html: Buffer; charset: string | null } | null> {
  // Five seconds for all of it, redirects included.
  const signal = AbortSignal.timeout(TIMEOUT);
  const work = async () => {
    let url = new URL(address);
    // Redirects are followed here, one at a time, so each new address
    // gets the same checks as the first.
    for (let hop = 0; hop <= MAX_REDIRECTS; hop++) {
      if (!allowed(url)) {
        note("refused, not plain http or https on a standard port", url.host);
        return null;
      }
      const answer = await request(url, signal);
      if (!answer) return null;
      if ("html" in answer) return { url, ...answer };
      if (!URL.canParse(answer.redirect, url)) return null;
      url = new URL(answer.redirect, url);
    }
    return null;
  };
  // The name lookup can't be cancelled, so the clock is watched here too.
  const late = new Promise<null>((done) =>
    signal.addEventListener("abort", () => done(null), { once: true }),
  );
  return Promise.race([work().catch(() => null), late]);
}
