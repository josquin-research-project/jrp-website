// JRP asset routing. PDFs use only the verified R2 index.
function createAssetDelivery(base, index, servers) {
  base = base.replace(/\/$/, '') + '/';
  function candidates(source) {
    if (!source || source === '#unavailable-score') return [];
    if (typeof crossProjectCandidates === 'function') {
      const imported = crossProjectCandidates(source);
      if (imported !== null) return imported;
    }
    // Published JRP PDFs come only from the verified R2 index.
    const pdfName = source.split('/').pop();
    if (pdfName.endsWith('.pdf')) {
      const pdfKey = index.pdfs?.[pdfName];
      return pdfKey ? [base + pdfKey] : [];
    }
    source = source.replace(/^https:\/\/github\.com\/([^/]+\/[^/]+)\/(?:tree|blob)\//, 'https://raw.githubusercontent.com/$1/');
    let key = index.sources[source];
    if (source.startsWith(base)) key = source.slice(base.length);
    for (const server of servers) {
      if (source.startsWith(server)) key = 'score-assets/' + source.slice(server.length);
    }
    // Old URLs are accepted only as lookup keys, never as network fallbacks.
    const urls = key ? [base + key] : [];
    const legacy = servers.some(server => source.startsWith(server)) ||
      /^https?:\/\/josquin\.stanford\.edu\/(?:data(?:[/?]|$)|cgi-bin\/)/.test(source);
    if (!legacy && (!key || /^https:\/\/raw\.githubusercontent\.com\/.*\.krn$/.test(source))) urls.push(source);
    return [...new Set(urls)].filter(url => !index.blocked.includes(url));
  }
  function preferred(url) { return candidates(url)[0] || '#unavailable-score'; }
  async function request(url, options = {}) {
    let lastError;
    for (const candidate of candidates(url)) {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 6000);
      const abort = () => controller.abort();
      if (options.signal?.aborted) { clearTimeout(timer); throw new Error('Request aborted'); }
      options.signal?.addEventListener('abort', abort, {once:true});
      try {
        const response = await fetch(candidate, {...options, signal:controller.signal});
        if (!response.ok || /text\/html/i.test(response.headers.get('content-type') || '')) {
          throw new Error('Invalid asset response: ' + response.status);
        }
        // Read the body inside the timeout, so a stalled download also falls back.
        const body = options.method === 'HEAD' ? null : await response.arrayBuffer();
        const result = new Response(body, {status:response.status, headers:response.headers});
        Object.defineProperty(result, 'url', {value:candidate});
        return result;
      } catch (error) {
        lastError = error;
        if (options.signal?.aborted) throw error;
      } finally {
        clearTimeout(timer);
        options.signal?.removeEventListener('abort', abort);
      }
    }
    throw lastError || new Error('Asset unavailable');
  }
  function media(element, url) {
    const urls = candidates(url);
    let position = 0;
    element.onerror = () => {
      if (++position >= urls.length) return;
      const resume = !element.paused;
      element.src = urls[position];
      element.load?.();
      if (resume && element.play) element.play().catch(() => {});
    };
    element.src = urls[0] || '';
  }
  return {base, index, candidates, preferred, fetch:request, media};
}
