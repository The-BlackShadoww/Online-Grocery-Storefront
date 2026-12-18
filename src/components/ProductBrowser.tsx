"use client";

import { useState, type ReactNode } from "react";
import { CHIP, PRODUCT_GRID, SEARCH_INPUT } from "./ui";

type Item = { id: number; title: string; tags: string[] };

/**
 * The search box and category buttons. The product cards are built on the
 * server and passed in; this part only decides which ones to show. It runs
 * in the browser, so filtering is instant and needs no internet.
 */
export function ProductBrowser({
  items,
  categories,
  cards,
}: {
  items: Item[];
  categories: string[];
  cards: Record<number, ReactNode>;
}) {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<string | null>(null);

  const search = query.trim().toLowerCase();
  const matches = (item: Item) =>
    (category === null || item.tags.includes(category)) &&
    (item.title.toLowerCase().includes(search) || item.tags.some((tag) => tag.includes(search)));
  const shown = items.filter(matches).length;

  function showAll() {
    setQuery("");
    setCategory(null);
  }

  return (
    <>
      <div className="sticky top-0 z-10 -mx-4 border-b border-gray-200 bg-white px-4 py-3">
        <label htmlFor="search" className="sr-only">
          Search groceries
        </label>
        <input
          id="search"
          type="search"
          placeholder="Search groceries"
          autoComplete="off"
          enterKeyHint="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          onKeyDown={(event) => {
            // The phone keyboard's Search key closes the keyboard, so the results show.
            if (event.key === "Enter") event.currentTarget.blur();
          }}
          className={SEARCH_INPUT}
        />
        {/* One row you can swipe on phones; wraps onto more rows on bigger screens. */}
        <div className="mt-3 flex gap-2 overflow-x-auto [scrollbar-width:none] sm:flex-wrap">
          <CategoryButton label="All" selected={category === null} onClick={() => setCategory(null)} />
          {categories.map((tag) => (
            <CategoryButton
              key={tag}
              label={capitalize(tag)}
              selected={category === tag}
              onClick={() => setCategory(tag)}
            />
          ))}
        </div>
      </div>

      <p className="mt-3 text-sm text-gray-600" aria-live="polite">
        {shown === items.length ? `${items.length} products` : `${shown} of ${items.length} products`}
      </p>

      <ul className={`mt-2 ${PRODUCT_GRID}`}>
        {items.map((item) => (
          // Hidden, not removed: photos that already loaded don't load again.
          <li key={item.id} hidden={!matches(item)}>
            {cards[item.id]}
          </li>
        ))}
      </ul>

      {shown === 0 && (
        <div className="py-12 text-center">
          <p className="text-gray-600">No groceries match your search.</p>
          <button
            type="button"
            onClick={showAll}
            className="mt-3 rounded-lg border border-gray-300 px-4 py-2 font-medium text-green-700"
          >
            Show all groceries
          </button>
        </div>
      )}
    </>
  );
}

function CategoryButton({
  label,
  selected,
  onClick,
}: {
  label: string;
  selected: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={onClick}
      className={`${CHIP} ${
        selected ? "border-green-700 bg-green-700 text-white" : "border-gray-300 bg-white text-gray-700"
      }`}
    >
      {label}
    </button>
  );
}

function capitalize(text: string): string {
  return text.charAt(0).toUpperCase() + text.slice(1);
}
