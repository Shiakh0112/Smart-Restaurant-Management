"use client";

// RESPONSIBILITY: Mobile menu browser for customer QR self-ordering.
// Renders search input, dietary filter tabs, Chef's Specials section,
// and category-grouped item cards with Add button.
// No data fetching — receives menuItems + cart via props.
// DATA FLOW: useCustomerOrder → customer/page.tsx → CustomerMenuBrowser → UI

import { useState, useMemo } from "react";
import { Search, Star, ShoppingCart, Plus, Check } from "lucide-react";
import type { AppMenuItem } from "@/types/appTypes";
import type {
  CustomerDietaryFilter,
  CustomerMenuBrowserProps,
} from "@/components/Customer/CustomerTypes";

// ─── Constants (Rule 35: No magic strings) ────────────────────────────────────

const DIETARY_TABS: { label: string; value: CustomerDietaryFilter }[] = [
  { label: "All",     value: "ALL"     },
  { label: "Veg",     value: "VEG"     },
  { label: "Non-Veg", value: "NON_VEG" },
  { label: "Jain",    value: "JAIN"    },
];

// Categories treated as "Veg" for dietary filter
const VEG_CATEGORIES    = ["Starters", "Main Course", "Breads", "Desserts"] as const;
// Categories treated as "Non-Veg"
const NON_VEG_KEYWORDS  = ["chicken", "mutton", "fish", "prawn", "egg", "meat"] as const;
// Jain-safe keywords in item name
const JAIN_SAFE_KEYWORDS = ["jain", "veg", "paneer", "dal", "roti", "naan", "rice", "lassi", "chai", "soda", "coffee", "gulab", "rasgulla", "kulfi", "brownie"] as const;

// ─── Pure Helpers ─────────────────────────────────────────────────────────────

function isNonVeg(item: AppMenuItem): boolean {
  const lower = item.name.toLowerCase();
  return NON_VEG_KEYWORDS.some((kw) => lower.includes(kw));
}

function isJainSafe(item: AppMenuItem): boolean {
  const lower = item.name.toLowerCase();
  // Non-veg items are never Jain
  if (isNonVeg(item)) return false;
  return JAIN_SAFE_KEYWORDS.some((kw) => lower.includes(kw));
}

function matchesDietaryFilter(item: AppMenuItem, filter: CustomerDietaryFilter): boolean {
  if (filter === "ALL")     return true;
  if (filter === "NON_VEG") return isNonVeg(item);
  if (filter === "VEG")     return !isNonVeg(item);
  if (filter === "JAIN")    return isJainSafe(item);
  return true;
}

// ─── Sub-components ───────────────────────────────────────────────────────────

// RESPONSIBILITY: Single menu item card with Add/Added button.
function MenuItemCard({
  item,
  inCart,
  onAdd,
}: {
  item:   AppMenuItem;
  inCart: boolean;
  onAdd:  (itemId: string) => void;
}) {
  const isNonVegItem = isNonVeg(item);

  return (
    <div className="flex items-start gap-3 rounded-xl border border-border bg-card p-3">
      {/* Veg / Non-Veg dot */}
      <div className="mt-1 shrink-0">
        <div
          className={`h-4 w-4 rounded-sm border-2 flex items-center justify-center ${
            isNonVegItem
              ? "border-danger"
              : "border-success"
          }`}
        >
          <div className={`h-2 w-2 rounded-full ${isNonVegItem ? "bg-danger" : "bg-success"}`} />
        </div>
      </div>

      {/* Info */}
      <div className="flex-1 min-w-0">
        <div className="flex items-start gap-1.5 flex-wrap">
          <p className="text-[14px] font-semibold text-text-primary leading-snug">{item.name}</p>
          {item.isSpecial && (
            <span className="flex items-center gap-0.5 rounded-full bg-warning-bg px-2 py-0.5 text-[10px] font-semibold text-warning">
              <Star size={9} fill="currentColor" />
              Special
            </span>
          )}
        </div>
        <p className="mt-0.5 text-[13px] font-bold text-text-primary">₹{item.price}</p>
        {item.variants.length > 0 && (
          <p className="text-[11px] text-text-secondary">
            {item.variants.map((v) => `${v.name} ₹${v.price}`).join(" · ")}
          </p>
        )}
      </div>

      {/* Add button */}
      {item.isAvailable ? (
        <button
          onClick={() => onAdd(item.id)}
          aria-label={`Add ${item.name} to cart`}
          className={[
            "shrink-0 flex items-center gap-1 rounded-lg px-3 py-1.5 text-[12px] font-semibold transition-colors",
            inCart
              ? "bg-success-bg text-success border border-success"
              : "bg-primary text-white hover:opacity-90 active:scale-95",
          ].join(" ")}
        >
          {inCart ? <Check size={13} /> : <Plus size={13} />}
          {inCart ? "Added" : "Add"}
        </button>
      ) : (
        <span className="shrink-0 rounded-lg border border-border px-3 py-1.5 text-[11px] text-text-disabled">
          Unavailable
        </span>
      )}
    </div>
  );
}

// RESPONSIBILITY: Category section with header + item list.
function CategorySection({
  category,
  items,
  cartItemIds,
  onAdd,
}: {
  category:    string;
  items:       AppMenuItem[];
  cartItemIds: Set<string>;
  onAdd:       (itemId: string) => void;
}) {
  return (
    <div className="flex flex-col gap-2">
      <h2 className="text-[12px] font-semibold uppercase tracking-wider text-text-secondary px-1">
        {category}
      </h2>
      {items.map((item) => (
        <MenuItemCard
          key={item.id}
          item={item}
          inCart={cartItemIds.has(item.id)}
          onAdd={onAdd}
        />
      ))}
    </div>
  );
}

// ─── Main Component ───────────────────────────────────────────────────────────

export function CustomerMenuBrowser({
  menuItems,
  cart,
  onAddToCart,
  onOpenCart,
}: CustomerMenuBrowserProps) {
  const [search,         setSearch]         = useState<string>("");
  const [dietaryFilter,  setDietaryFilter]  = useState<CustomerDietaryFilter>("ALL");

  const cartItemIds  = useMemo(() => new Set(cart.map((c) => c.itemId)), [cart]);
  const cartQtyTotal = useMemo(() => cart.reduce((sum, c) => sum + c.qty, 0), [cart]);

  // Filter + search
  const filteredItems = useMemo(() => {
    const query = search.toLowerCase().trim();
    return menuItems.filter((item) => {
      const matchesSearch   = query === "" || item.name.toLowerCase().includes(query);
      const matchesDietary  = matchesDietaryFilter(item, dietaryFilter);
      return matchesSearch && matchesDietary;
    });
  }, [menuItems, search, dietaryFilter]);

  // Chef's Specials
  const specials = useMemo(
    () => filteredItems.filter((i) => i.isSpecial && i.isAvailable),
    [filteredItems]
  );

  // Group by category (excluding specials section duplication)
  const categoryMap = useMemo(() => {
    const map = new Map<string, AppMenuItem[]>();
    for (const item of filteredItems) {
      const existing = map.get(item.category) ?? [];
      map.set(item.category, [...existing, item]);
    }
    return map;
  }, [filteredItems]);

  return (
    <div className="flex flex-col pb-28">

      {/* Search + filters bar */}
      <div className="flex flex-col gap-3 pb-4 border-b border-border">

        {/* Table info + cart button */}
        <div className="flex items-center justify-between">
          <div>
            <p className="text-[16px] font-bold text-text-primary">Self-Order Menu</p>
            <p className="text-[12px] text-text-secondary">Browse and add items to your order</p>
          </div>
          {cartQtyTotal > 0 && (
            <button
              onClick={onOpenCart}
              aria-label="Open cart"
              className="relative flex items-center gap-2 rounded-xl bg-primary px-4 py-2 text-[13px] font-semibold text-white active:scale-95 transition-transform"
            >
              <ShoppingCart size={16} />
              Cart
              <span className="absolute -top-1.5 -right-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-danger text-[10px] font-bold text-white">
                {cartQtyTotal}
              </span>
            </button>
          )}
        </div>

        {/* Search */}
        <div className="relative">
          <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-text-secondary" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search dishes…"
            className="w-full rounded-xl border border-border bg-input py-2.5 pl-9 pr-4 text-[14px] text-text-primary placeholder:text-text-disabled focus:border-border-focus focus:outline-none"
          />
        </div>

        {/* Dietary filter tabs */}
        <div className="flex gap-2 overflow-x-auto scrollbar-none pb-0.5">
          {DIETARY_TABS.map((tab) => (
            <button
              key={tab.value}
              onClick={() => setDietaryFilter(tab.value)}
              className={[
                "shrink-0 rounded-full px-4 py-1.5 text-[12px] font-semibold transition-colors",
                dietaryFilter === tab.value
                  ? "bg-primary text-white"
                  : "border border-border text-text-secondary hover:border-primary hover:text-primary",
              ].join(" ")}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Content */}
      <div className="flex flex-col gap-6 pt-5">

        {/* Chef's Specials */}
        {specials.length > 0 && (
          <div className="flex flex-col gap-2">
            <div className="flex items-center gap-2">
              <Star size={14} className="text-warning" fill="currentColor" />
              <h2 className="text-[12px] font-semibold uppercase tracking-wider text-warning">
                Chef&apos;s Specials
              </h2>
            </div>
            {specials.map((item) => (
              <MenuItemCard
                key={item.id}
                item={item}
                inCart={cartItemIds.has(item.id)}
                onAdd={onAddToCart}
              />
            ))}
          </div>
        )}

        {/* Category sections */}
        {categoryMap.size === 0 ? (
          <div className="flex flex-col items-center gap-3 py-16 text-center">
            <Search size={36} className="text-text-disabled" />
            <p className="text-[14px] text-text-secondary">No items found</p>
            <p className="text-[12px] text-text-disabled">Try a different search or filter</p>
          </div>
        ) : (
          Array.from(categoryMap.entries()).map(([category, items]) => (
            <CategorySection
              key={category}
              category={category}
              items={items}
              cartItemIds={cartItemIds}
              onAdd={onAddToCart}
            />
          ))
        )}
      </div>

      {/* Floating View Cart button */}
      {cartQtyTotal > 0 && (
        <div className="fixed bottom-6 right-6 z-30">
          <button
            onClick={onOpenCart}
            className="flex items-center gap-2 rounded-2xl bg-primary px-5 py-3 shadow-lg shadow-primary/30 active:scale-95 transition-transform"
          >
            <span className="flex h-5 w-5 items-center justify-center rounded-full bg-white/20 text-[11px] font-bold text-white">
              {cartQtyTotal}
            </span>
            <span className="text-[13px] font-semibold text-white">View Cart</span>
            <ShoppingCart size={16} className="text-white" />
          </button>
        </div>
      )}
    </div>
  );
}
