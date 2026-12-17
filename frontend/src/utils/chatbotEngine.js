import { CAR_OIL_DATA, CHATBOT_CONFIG } from '../data/chatbotData.js';

const normalizeText = (value = '') =>
  value
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

const STOP_WORDS = new Set([
  'i',
  'me',
  'my',
  'we',
  'you',
  'your',
  'want',
  'need',
  'looking',
  'look',
  'for',
  'to',
  'buy',
  'get',
  'find',
  'search',
  'check',
  'show',
  'give',
  'suggest',
  'recommend',
  'recommended',
  'please',
  'pls',
  'do',
  'does',
  'did',
  'have',
  'has',
  'is',
  'are',
  'was',
  'there',
  'any',
  'some',
  'a',
  'an',
  'the',
  'of',
  'in',
  'on',
  'at',
  'with',
  'from',
  'about',
  'can',
  'could',
  'would',
  'like',
  'available',
  'availability',
  'stock',
  'inventory',
  'store',
  'shop',
  'item',
  'items',
  'product',
  'products',
  'best',
  'suitable',
  'car',
  'vehicle',
]);

const tokenizeQuery = (text) => {
  const clean = normalizeText(text);
  if (!clean) return [];
  return clean
    .split(' ')
    .filter((word) => word.length >= 2 && !STOP_WORDS.has(word));
};

// Simple singularization helper so "brushes" matches "brush", "coolants" matches "coolant"
const stemWord = (word) => {
  if (word.length > 4 && word.endsWith('es')) return word.slice(0, -2);
  if (word.length > 3 && word.endsWith('s')) return word.slice(0, -1);
  return word;
};

/**
 * Dynamically build unique "Make Model" quick-reply options from CAR_OIL_DATA
 */
export const getPopularCarSuggestions = (limit = 6) => {
  const seen = new Set();
  const list = [];
  for (const item of CAR_OIL_DATA) {
    const label = `${item.make} ${item.model}`.trim();
    const key = label.toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      list.push(label);
    }
    if (list.length >= limit) break;
  }
  return list;
};

/**
 * Extract a 4-digit model year (1970 - 2030) from user text
 */
export const extractYear = (text) => {
  const match = text.match(/\b(19[7-9]\d|20[0-3]\d)\b/);
  return match ? parseInt(match[1], 10) : null;
};

/**
 * Strip the year and common filler phrases to isolate the car name
 */
const stripYearAndFillers = (text) => {
  return normalizeText(text)
    .replace(/\b(19[7-9]\d|20[0-3]\d)\b/g, ' ')
    .replace(
      /\b(my|car|is|a|an|the|model|year|i|have|drive|need|want|oil|for|best|recommended|what|about|check|suggest|please|engine|do|you|available)\b/g,
      ' '
    )
    .replace(/\s+/g, ' ')
    .trim();
};

/**
 * Find all entries in CAR_OIL_DATA matching a car query
 */
const findCarEntries = (query) => {
  const clean = normalizeText(query);
  if (!clean) return { matches: [], makeOnlyModels: [] };

  const scored = [];
  for (const item of CAR_OIL_DATA) {
    const makeLower = normalizeText(item.make);
    const modelLower = normalizeText(item.model);
    const fullLower = `${makeLower} ${modelLower}`.trim();
    const aliases = (item.aliases || []).map(normalizeText);

    let score = 0;

    if (clean === fullLower || clean === modelLower || aliases.includes(clean)) {
      score = 100;
    } else if (
      clean.includes(fullLower) ||
      (modelLower.length >= 3 && clean.includes(modelLower))
    ) {
      score = 85;
    } else if (aliases.some((alias) => alias.length >= 3 && clean.includes(alias))) {
      score = 80;
    } else if (
      fullLower.includes(clean) &&
      clean.length >= 3 &&
      clean !== makeLower
    ) {
      score = 65;
    } else {
      const tokens = clean.split(' ').filter((t) => t.length >= 2);
      const modelTokens = modelLower.split(' ').filter((t) => t.length >= 3);
      const hasModelToken = modelTokens.some((mt) => tokens.includes(mt));
      if (hasModelToken) {
        score = tokens.includes(makeLower) ? 90 : 75;
      }
    }

    if (score > 0) {
      scored.push({ item, score });
    }
  }

  if (scored.length > 0) {
    const topScore = Math.max(...scored.map((s) => s.score));
    const best = scored
      .filter((s) => s.score >= topScore - 10)
      .map((s) => s.item);
    return { matches: best, makeOnlyModels: [] };
  }

  // Check if user typed only a car make (e.g., "Toyota")
  const makeEntries = CAR_OIL_DATA.filter(
    (item) => normalizeText(item.make) === clean || clean.includes(normalizeText(item.make))
  );
  if (makeEntries.length > 0) {
    const uniqueModels = [];
    const seen = new Set();
    for (const item of makeEntries) {
      const label = `${item.make} ${item.model}`;
      if (!seen.has(label.toLowerCase())) {
        seen.add(label.toLowerCase());
        uniqueModels.push(label);
      }
    }
    return { matches: [], makeOnlyModels: uniqueModels };
  }

  return { matches: [], makeOnlyModels: [] };
};

/**
 * Search live store inventory products by user query.
 * Distinguishes exact/direct matches from partial/related matches.
 */
export const searchInventory = (rawQuery, inventory = []) => {
  if (!Array.isArray(inventory) || inventory.length === 0) {
    return { directMatches: [], relatedMatches: [], searchPhrase: '' };
  }

  const tokens = tokenizeQuery(rawQuery);
  const searchPhrase = tokens.join(' ');
  if (tokens.length === 0) {
    return { directMatches: [], relatedMatches: [], searchPhrase: '' };
  }

  const stemmedTokens = tokens.map(stemWord);
  const direct = [];
  const related = [];

  for (const product of inventory) {
    const nameText = normalizeText(product.name || '');
    const catText = normalizeText(product.category || '');
    const brandText = normalizeText(product.brand || '');
    const descText = normalizeText(product.description || '');
    const combinedText = `${nameText} ${catText} ${brandText} ${descText}`;

    const matchWordIn = (text, word, stemmed) =>
      text.includes(word) || (stemmed.length >= 3 && text.includes(stemmed));

    let nameHits = 0;
    let combinedHits = 0;

    for (let i = 0; i < tokens.length; i++) {
      if (matchWordIn(nameText, tokens[i], stemmedTokens[i])) nameHits += 1;
      if (matchWordIn(combinedText, tokens[i], stemmedTokens[i])) combinedHits += 1;
    }

    if (combinedHits === 0) continue;

    const exactPhraseInName = searchPhrase.length >= 3 && nameText.includes(searchPhrase);
    const allTokensInCombined = combinedHits === tokens.length;
    const allTokensInName = nameHits === tokens.length;
    const inStockBoost = (product.countInStock || 0) > 0 ? 15 : 0;

    if (exactPhraseInName || allTokensInName || allTokensInCombined) {
      const score =
        (exactPhraseInName ? 120 : 0) +
        (allTokensInName ? 90 : 60) +
        nameHits * 10 +
        inStockBoost;
      direct.push({ product, score });
    } else if (combinedHits > 0) {
      // Partial match (e.g., "cleaning brush" -> matched "cleaning" in Car Shampoo & Cleaning items)
      const score = nameHits * 20 + combinedHits * 10 + inStockBoost;
      related.push({ product, score });
    }
  }

  direct.sort((a, b) => b.score - a.score);
  related.sort((a, b) => b.score - a.score);

  return {
    directMatches: direct.map((d) => d.product),
    relatedMatches: related.map((r) => r.product),
    searchPhrase,
  };
};

/**
 * Pick the best entry for a given year from matched car entries
 */
const matchByYear = (entries, year) => {
  if (!entries || entries.length === 0) {
    return { entry: null, exactYear: false };
  }

  const exact = entries.find((item) => year >= item.yearFrom && year <= item.yearTo);
  if (exact) {
    return { entry: exact, exactYear: true };
  }

  let closest = entries[0];
  let minDist = Infinity;
  for (const item of entries) {
    const dist =
      year < item.yearFrom ? item.yearFrom - year : year > item.yearTo ? year - item.yearTo : 0;
    if (dist < minDist) {
      minDist = dist;
      closest = item;
    }
  }

  return { entry: closest, exactYear: false };
};

const buildYearChips = (entries) => {
  if (!entries || entries.length === 0) {
    return ['2026', '2022', '2018', '2014'];
  }
  const years = new Set();
  for (const item of entries) {
    years.add(String(Math.min(item.yearTo, new Date().getFullYear())));
    const mid = Math.round((item.yearFrom + Math.min(item.yearTo, new Date().getFullYear())) / 2);
    years.add(String(mid));
    years.add(String(item.yearFrom));
  }
  return Array.from(years)
    .sort((a, b) => Number(b) - Number(a))
    .slice(0, 4);
};

const formatRecommendationResponse = (carLabel, year, entries) => {
  const { entry, exactYear } = matchByYear(entries, year);

  if (entry) {
    const vehicleTitle = `${entry.make} ${entry.model} (${year})`;
    const intro = exactYear
      ? `Here is the best suitable option for your **${vehicleTitle}**:`
      : `We don't have ${year} listed specifically, so here is the closest match from our guide for **${entry.make} ${entry.model}** (${entry.yearFrom}–${entry.yearTo}):`;

    return {
      nextStep: 'completed',
      nextCar: `${entry.make} ${entry.model}`,
      botMessage: {
        sender: 'bot',
        text: intro,
        recommendation: {
          vehicle: vehicleTitle,
          recommendedOil: entry.recommendedOil,
          viscosity: entry.viscosity,
          oilCapacity: entry.oilCapacity,
          changeInterval: entry.changeInterval,
          otherRecommendations: entry.otherRecommendations || [],
          details: entry.details,
          productCategory: entry.productCategory || 'Oil & Additives',
          searchTerm: entry.searchTerm || '',
        },
        quickReplies: ['Check another car'],
      },
    };
  }

  const fallback = CHATBOT_CONFIG.fallbackDetails;
  return {
    nextStep: 'completed',
    nextCar: carLabel,
    botMessage: {
      sender: 'bot',
      text: `I don't have exact specs saved for **${carLabel} (${year})** yet, but here is our general suggestion:`,
      recommendation: {
        vehicle: `${carLabel} (${year})`,
        recommendedOil: fallback.recommendedOil,
        viscosity: fallback.viscosity,
        oilCapacity: 'Check owner manual',
        changeInterval: fallback.changeInterval,
        otherRecommendations: [],
        details: fallback.details,
        productCategory: fallback.productCategory || 'Oil & Additives',
        searchTerm: fallback.searchTerm || '',
      },
      quickReplies: ['Check another car', ...getPopularCarSuggestions(3)],
    },
  };
};

const formatInventoryResponse = (rawInput, inventoryResult, inventoryLoaded) => {
  const { directMatches, relatedMatches, searchPhrase } = inventoryResult;
  const label = searchPhrase || rawInput.trim();

  if (!inventoryLoaded) {
    return {
      nextStep: 'ask_model',
      nextCar: '',
      botMessage: {
        sender: 'bot',
        text: `I couldn't reach the store inventory right now to check **${label}**. You can browse the products page directly or ask me about engine oil for your car.`,
        quickReplies: getPopularCarSuggestions(4),
      },
    };
  }

  // 1. Direct matches found in inventory
  if (directMatches.length > 0) {
    const inStock = directMatches.filter((p) => (p.countInStock || 0) > 0);
    const outOfStock = directMatches.filter((p) => (p.countInStock || 0) <= 0);

    if (inStock.length > 0) {
      const topProducts = inStock.slice(0, 4);
      return {
        nextStep: 'ask_model',
        nextCar: '',
        botMessage: {
          sender: 'bot',
          text:
            topProducts.length === 1
              ? `Yes! We have **${topProducts[0].name}** available in our inventory:`
              : `Yes! I checked our inventory and found **${inStock.length}** available option(s) matching **${label}**:`,
          inventoryProducts: topProducts,
          quickReplies: ['Check another car'],
        },
      };
    }

    // Found in catalog, but currently out of stock
    const fallbackRelated = relatedMatches.filter((p) => (p.countInStock || 0) > 0).slice(0, 3);
    return {
      nextStep: 'ask_model',
      nextCar: '',
      botMessage: {
        sender: 'bot',
        text:
          fallbackRelated.length > 0
            ? `**${outOfStock[0].name}** is currently **out of stock** in our inventory. Here are related items currently available:`
            : `Sorry, **${outOfStock[0].name}** is currently **out of stock** in our inventory.`,
        inventoryProducts: fallbackRelated.length > 0 ? fallbackRelated : outOfStock.slice(0, 2),
        quickReplies: ['Check another car'],
      },
    };
  }

  // 2. Exact item not in inventory, but related in-stock items exist
  const availableRelated = relatedMatches.filter((p) => (p.countInStock || 0) > 0).slice(0, 3);
  if (availableRelated.length > 0) {
    return {
      nextStep: 'ask_model',
      nextCar: '',
      botMessage: {
        sender: 'bot',
        text: `Sorry, we don't currently have **${label}** in our store inventory. However, here are related items currently in stock that might help:`,
        inventoryProducts: availableRelated,
        quickReplies: ['Check another car'],
      },
    };
  }

  // 3. Not found in inventory or car data
  return {
    nextStep: 'ask_model',
    nextCar: '',
    botMessage: {
      sender: 'bot',
      text: `Sorry, **${label}** is not currently available in our store inventory. You can ask about other store items (like brake fluid, coolant, car shampoo, or tools), or pick a car model below for an engine oil recommendation:`,
      quickReplies: getPopularCarSuggestions(4),
    },
  };
};

/**
 * Main conversational handler
 */
export const processUserMessage = (rawInput, state, inventory = [], inventoryLoaded = true) => {
  const input = rawInput.trim();
  const lower = normalizeText(input);

  // Reset commands
  if (
    ['check another car', 'another car', 'restart', 'reset', 'start over', 'new car'].includes(
      lower
    )
  ) {
    return {
      nextStep: 'ask_model',
      nextCar: '',
      botMessage: {
        sender: 'bot',
        text: 'Sure! Ask about any product in our store, or tell me your car model & year for an oil recommendation:',
        quickReplies: getPopularCarSuggestions(6),
      },
    };
  }

  // Greeting / help
  if (['hi', 'hello', 'hey', 'salam', 'assalam o alaikum', 'help'].includes(lower)) {
    return {
      nextStep: 'ask_model',
      nextCar: '',
      botMessage: {
        sender: 'bot',
        text: 'Hello! Tell me your car model & year for an oil recommendation, or ask me to check if a product (like car shampoo, coolant, brake oil, or tools) is in stock.',
        quickReplies: getPopularCarSuggestions(6),
      },
    };
  }

  const year = extractYear(input);
  const cleanedCarText = stripYearAndFillers(input);
  const { matches, makeOnlyModels } = findCarEntries(cleanedCarText);

  // Case 1: User gave BOTH a car (known or unlisted) AND a 4-digit year
  if (year && cleanedCarText.length >= 2) {
    if (matches.length > 0) {
      return formatRecommendationResponse(`${matches[0].make} ${matches[0].model}`, year, matches);
    }
    if (makeOnlyModels.length > 0) {
      return {
        nextStep: 'ask_model',
        nextCar: '',
        botMessage: {
          sender: 'bot',
          text: `Which ${cleanedCarText} model do you have for ${year}?`,
          quickReplies: makeOnlyModels.map((m) => `${m} ${year}`),
        },
      };
    }
    const prettyCar = cleanedCarText
      .split(' ')
      .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
      .join(' ');
    return formatRecommendationResponse(prettyCar, year, []);
  }

  // Case 2: User provided ONLY a 4-digit year (and we already have a car saved)
  if (year && !cleanedCarText) {
    if (state.selectedCar) {
      const savedLookup = findCarEntries(state.selectedCar);
      return formatRecommendationResponse(state.selectedCar, year, savedLookup.matches);
    }
    return {
      nextStep: 'ask_model',
      nextCar: '',
      botMessage: {
        sender: 'bot',
        text: `Got the year (${year})! Which car model do you have?`,
        quickReplies: getPopularCarSuggestions(4).map((m) => `${m} ${year}`),
      },
    };
  }

  // Case 3: Known car make only (e.g. "Toyota")
  if (makeOnlyModels.length > 0) {
    return {
      nextStep: 'ask_model',
      nextCar: '',
      botMessage: {
        sender: 'bot',
        text: 'Which model do you have? Pick one below or type your model and year:',
        quickReplies: makeOnlyModels,
      },
    };
  }

  // Case 4: Known car model from CAR_OIL_DATA without a year -> ask for model year
  if (matches.length > 0) {
    const carLabel = `${matches[0].make} ${matches[0].model}`;
    return {
      nextStep: 'ask_year',
      nextCar: carLabel,
      botMessage: {
        sender: 'bot',
        text: `Great, **${carLabel}**! What model year is your car?`,
        quickReplies: buildYearChips(matches),
      },
    };
  }

  // Case 5: Not a known car model -> check live store inventory first!
  const inventoryResult = searchInventory(input, inventory);
  if (inventoryResult.searchPhrase) {
    return formatInventoryResponse(input, inventoryResult, inventoryLoaded);
  }

  // Case 6: We were waiting for a year and user typed something short/invalid
  if (state.step === 'ask_year' && state.selectedCar) {
    return {
      nextStep: 'ask_year',
      nextCar: state.selectedCar,
      botMessage: {
        sender: 'bot',
        text: `Please enter a valid 4-digit model year for your **${state.selectedCar}** (for example, 2022 or 2026).`,
        quickReplies: ['2026', '2022', '2018', '2014'],
      },
    };
  }

  // Default fallback
  return {
    nextStep: 'ask_model',
    nextCar: '',
    botMessage: {
      sender: 'bot',
      text: 'Tell me your car model & year for an oil recommendation, or type a product name to check store availability.',
      quickReplies: getPopularCarSuggestions(6),
    },
  };
};
