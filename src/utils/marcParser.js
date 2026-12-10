import { formatISBN } from './formatters';

function cleanTrailingPunctuation(text) {
  return String(text || '')
    .replace(/\s*[/:;,=]+$/g, '')
    .trim();
}

function parseSubfields(rawContent) {
  const normalized = String(rawContent || '').replace(/[‡|]/g, '$');
  const subfields = [];
  const regex = /\$([a-z0-9])\s*([^$]*)/gi;
  let match;
  while ((match = regex.exec(normalized)) !== null) {
    const code = match[1].toLowerCase();
    const val = match[2].trim();
    if (val) {
      subfields.push({ code, value: val });
    }
  }
  return subfields;
}

function groupMarcLines(rawText) {
  const lines = String(rawText || '').replace(/\r\n/g, '\n').split('\n');
  const records = [];
  // Detecta início de linha com tag MARC de 3 dígitos (ex: 020, 100, 245, 697)
  // Aceita indicadores opcionais depois da tag (ex: "245 10 $a...", "100\t1\t$a...", "260\t$a...")
  const tagLineRegex = /^\s*(\d{3})(?:\s+([0-9#_]{1,2}))?(?:\s+(.*))?$/;

  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed) continue;
    if (/^MARC\s*-/i.test(trimmed) || /^Exibi[cç][aã]o\s*-\s*MARC/i.test(trimmed)) {
      continue;
    }

    const match = line.match(tagLineRegex);
    if (match) {
      const tag = match[1];
      const ind = match[2] || '';
      let content = (match[3] || '').trim();

      // Caso o sistema coloque apenas indicadores numéricos soltos antes do conteúdo na mesma linha
      if (!content && ind && !/^[0-9#_]{1,2}$/.test(ind)) {
        content = ind;
      }

      records.push({ tag, content });
    } else if (records.length > 0) {
      // Continuação da tag anterior (como múltiplos $a no campo 697)
      records[records.length - 1].content = `${records[records.length - 1].content} ${trimmed}`.trim();
    }
  }

  return records;
}

export function parseMarc21Text(rawText) {
  const records = groupMarcLines(rawText);
  if (records.length === 0) {
    return {
      ok: false,
      error: 'Nenhum campo MARC 21 válido encontrado. Verifique se as linhas começam com os códigos (ex: 100, 245, 260).',
    };
  }

  let title = '';
  let subtitle = '';
  const authors = [];
  let edition = '';
  let city = '';
  let publisher = '';
  let year = '';
  let isbn = '';
  let defaultLocation = '';
  const summaryParts = [];
  const keywords = [];

  const addAuthorUnique = (name) => {
    const cleaned = cleanTrailingPunctuation(name).replace(/\.$/, '').trim();
    if (cleaned && !authors.some((a) => a.toLowerCase() === cleaned.toLowerCase())) {
      authors.push(cleaned);
    }
  };

  const addKeywordUnique = (kw) => {
    const cleaned = cleanTrailingPunctuation(kw).replace(/\.$/, '').trim();
    if (cleaned && !keywords.some((k) => k.toLowerCase() === cleaned.toLowerCase())) {
      keywords.push(cleaned);
    }
  };

  for (const { tag, content } of records) {
    const subs = parseSubfields(content);
    const getSub = (code) => subs.find((s) => s.code === code)?.value || '';
    const getAllSub = (code) => subs.filter((s) => s.code === code).map((s) => s.value);

    // 008: posição 7-10 pode conter o ano de publicação caso falte no 260/264
    if (tag === '008' && !year) {
      const m008 = content.match(/^\d{6}[a-z](\d{4})/i);
      if (m008) {
        year = m008[1];
      }
    }

    // 020: ISBN
    if (tag === '020' && !isbn) {
      const rawIsbn = getSub('a') || content;
      const digitsOnly = rawIsbn.replace(/[^0-9Xx]/g, '').slice(0, 13);
      if (digitsOnly.length >= 10) {
        isbn = formatISBN(digitsOnly);
      }
    }

    // 082 (CDD), 090 / 092 (Classificação local / Cutter)
    if ((tag === '090' || tag === '092' || tag === '082') && !defaultLocation) {
      const a = getSub('a');
      const b = getSub('b');
      const loc = [a, b].filter(Boolean).join(' ').trim();
      if (loc) {
        defaultLocation = tag === '082' ? `CDD ${loc}` : loc;
      }
    }

    // 100 / 110 / 111: Autor principal
    if (tag === '100' || tag === '110' || tag === '111') {
      const a = getSub('a') || content;
      if (a) addAuthorUnique(a);
    }

    // 700 / 710 / 711: Autores secundários
    if (tag === '700' || tag === '710' || tag === '711') {
      const a = getSub('a') || content;
      if (a) addAuthorUnique(a);
    }

    // 245: Título ($a) e Subtítulo ($b)
    if (tag === '245') {
      const a = getSub('a');
      const b = getSub('b');
      if (a) title = cleanTrailingPunctuation(a);
      if (b) subtitle = cleanTrailingPunctuation(b);
    }

    // 250: Edição
    if (tag === '250' && !edition) {
      const a = getSub('a') || content;
      if (a) edition = cleanTrailingPunctuation(a);
    }

    // 260 / 264: Imprenta (Cidade $a, Editora $b, Ano $c)
    if (tag === '260' || tag === '264') {
      const a = getSub('a');
      const b = getSub('b');
      const c = getSub('c');
      if (a && !city) city = cleanTrailingPunctuation(a);
      if (b && !publisher) publisher = cleanTrailingPunctuation(b);
      if (c) {
        const yearMatch = c.match(/\d{4}/);
        if (yearMatch) year = yearMatch[0];
      }
    }

    // 520 (Resumo) e 500 (Nota geral)
    if (tag === '520') {
      const a = getSub('a') || content;
      if (a) summaryParts.unshift(a.trim());
    } else if (tag === '500') {
      const a = getSub('a') || content;
      if (a) summaryParts.push(a.trim());
    }

    // 650 / 651 / 653 / 697: Assuntos / Palavras-chave
    if (tag === '650' || tag === '651' || tag === '653' || tag === '697') {
      const allA = getAllSub('a');
      if (allA.length > 0) {
        allA.forEach(addKeywordUnique);
      } else if (content) {
        addKeywordUnique(content);
      }
    }
  }

  return {
    ok: true,
    data: {
      title,
      subtitle,
      authors: authors.length > 0 ? authors : [''],
      edition,
      city,
      publisher,
      year,
      isbn,
      defaultLocation,
      summary: summaryParts.join(' — '),
      keywords: keywords.length > 0 ? keywords : [''],
    },
    stats: {
      tagsRead: records.length,
      authorsCount: authors.length,
      keywordsCount: keywords.length,
    },
  };
}

export const MARC_EXAMPLE_TEXT = `020\t\t$a 9788515026876
090\t\t$a 7.071.5 $b TATp
100\t1\t$a Tatit, Ana
245\t10\t$a 300 propostas de artes visuais / $c Ana Tatit
260\t\t$a São Paulo : $b Edições Loyola, $c 2009.
300\t\t$a 286 p.
500\t\t$a Índice remissivo
697\t\t$a Educação artística
\t\t$a Arte - educação
\t\t$a Arte - material didático (pintura, desenho, escultura)
700\t\t$a Machado, Maria Silvia M`;
