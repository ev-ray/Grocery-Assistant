"use client";

import type { Session } from "@supabase/supabase-js";
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { buildGroceryList, pantryAfterOrder, type GroceryList } from "@/lib/planner";
import { supabase } from "@/lib/supabase/client";
import type { PantryItem, ProductOption, Rating } from "@/lib/types";

export interface Household {
  id: string;
  name: string;
  invite_code: string;
  meals_per_week: number;
}
export interface Member {
  user_id: string;
  display_name: string | null;
}
export interface PlanMeal {
  id: string;
  recipe_id: string;
  position: number;
  cooked_at: string | null;
}
export interface Plan {
  id: string;
  status: "planning" | "ordered";
  ordered_at: string | null;
  created_at: string;
  meals: PlanMeal[];
}

type Status = "loading" | "signed-out" | "no-household" | "ready" | "error";

interface AppState {
  status: Status;
  error: string | null;
  session: Session | null;
  userId: string | null;
  household: Household | null;
  members: Member[];
  /** The plan being built for the next grocery order. */
  nextPlan: Plan | null;
  /** The most recent ordered plan: what you're cooking now. */
  currentPlan: Plan | null;
  ratings: Rating[];
  pantry: PantryItem[];
  products: ProductOption[];
  skip: Set<string>;
  list: GroceryList;
  averageStars: Map<string, number>;
  recentlyCooked: Set<string>;
  memberName: (userId: string) => string;
  toast: string | null;

  reload: () => Promise<void>;
  showToast: (text: string) => void;
  toggleMeal: (recipeId: string) => Promise<void>;
  setMeals: (recipeIds: string[]) => Promise<void>;
  setCooked: (planMealId: string, cooked: boolean) => Promise<void>;
  rate: (recipeId: string, stars: number, notes: string) => Promise<void>;
  savePantry: (item: PantryItem) => Promise<void>;
  removePantry: (ingredientId: string) => Promise<void>;
  saveProduct: (option: ProductOption) => Promise<void>;
  removeProduct: (ingredientId: string, itemId: string) => Promise<void>;
  updateProducts: (options: ProductOption[]) => Promise<void>;
  toggleSkip: (ingredientId: string) => void;
  placeOrder: () => Promise<void>;
  updateHousehold: (patch: Partial<Pick<Household, "name" | "meals_per_week">>) => Promise<void>;
  createHousehold: (householdName: string, memberName: string) => Promise<void>;
  joinHousehold: (code: string, memberName: string) => Promise<void>;
  signOut: () => Promise<void>;
}

const Ctx = createContext<AppState | null>(null);
/** Exposed for the design preview, which supplies sample state. */
export const AppContext = Ctx;
export type { AppState };

export function useApp(): AppState {
  const v = useContext(Ctx);
  if (!v) throw new Error("useApp outside AppProvider");
  return v;
}

const today = () => new Date().toLocaleDateString("en-CA"); // YYYY-MM-DD in local time

function readSkip(planId: string | undefined): Set<string> {
  if (!planId) return new Set();
  try {
    return new Set(JSON.parse(localStorage.getItem(`skip:${planId}`) ?? "[]") as string[]);
  } catch {
    return new Set();
  }
}

export function AppProvider({ children }: { children: ReactNode }) {
  const sb = supabase();
  const [status, setStatus] = useState<Status>("loading");
  const [error, setError] = useState<string | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [household, setHousehold] = useState<Household | null>(null);
  const [members, setMembers] = useState<Member[]>([]);
  const [nextPlan, setNextPlan] = useState<Plan | null>(null);
  const [currentPlan, setCurrentPlan] = useState<Plan | null>(null);
  const [ratings, setRatings] = useState<Rating[]>([]);
  const [pantry, setPantry] = useState<PantryItem[]>([]);
  const [products, setProducts] = useState<ProductOption[]>([]);
  const [skip, setSkip] = useState<Set<string>>(new Set());
  const [toast, setToast] = useState<string | null>(null);
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const userId = session?.user.id ?? null;

  const showToast = useCallback((text: string) => {
    setToast(text);
    if (toastTimer.current) clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(null), 2600);
  }, []);

  const fail = useCallback(
    (message: string, e?: unknown) => {
      console.error(message, e);
      showToast(message);
    },
    [showToast],
  );

  const loadPlan = useCallback(
    async (row: { id: string; status: Plan["status"]; ordered_at: string | null; created_at: string } | null) => {
      if (!row) return null;
      const { data } = await sb.from("plan_meals").select("id, recipe_id, position, cooked_at").eq("plan_id", row.id).order("position");
      return { ...row, meals: (data ?? []) as PlanMeal[] } as Plan;
    },
    [sb],
  );

  const load = useCallback(
    async (uid: string) => {
      const { data: membership, error: mErr } = await sb
        .from("household_members")
        .select("household_id")
        .eq("user_id", uid)
        .order("joined_at")
        .limit(1);
      if (mErr) {
        setError(mErr.message);
        setStatus("error");
        return;
      }
      const hid = membership?.[0]?.household_id as string | undefined;
      if (!hid) {
        setStatus("no-household");
        return;
      }

      const [h, m, planning, ordered, r, p, prod] = await Promise.all([
        sb.from("households").select("id, name, invite_code, meals_per_week").eq("id", hid).single(),
        sb.from("household_members").select("user_id, display_name").eq("household_id", hid),
        sb.from("plans").select("id, status, ordered_at, created_at").eq("household_id", hid).eq("status", "planning").order("created_at", { ascending: false }).limit(1),
        sb.from("plans").select("id, status, ordered_at, created_at").eq("household_id", hid).eq("status", "ordered").order("ordered_at", { ascending: false }).limit(1),
        sb.from("ratings").select("recipe_id, user_id, stars, notes, updated_at").eq("household_id", hid),
        sb.from("pantry_items").select("ingredient_id, quantity, status, expires_on").eq("household_id", hid),
        sb.from("product_mappings").select("*").eq("household_id", hid),
      ]);
      if (h.error) {
        setError(h.error.message);
        setStatus("error");
        return;
      }

      let planningRow = planning.data?.[0] ?? null;
      if (!planningRow) {
        const created = await sb
          .from("plans")
          .insert({ household_id: hid, week_start: today() })
          .select("id, status, ordered_at, created_at")
          .single();
        planningRow = created.data;
      }
      const [np, cp] = await Promise.all([loadPlan(planningRow), loadPlan(ordered.data?.[0] ?? null)]);

      setHousehold(h.data as Household);
      setMembers((m.data ?? []) as Member[]);
      setNextPlan(np);
      setCurrentPlan(cp);
      setRatings((r.data ?? []) as Rating[]);
      setPantry((p.data ?? []) as PantryItem[]);
      setProducts((prod.data ?? []) as ProductOption[]);
      setSkip(readSkip(np?.id));
      setStatus("ready");
    },
    [sb, loadPlan],
  );

  const reload = useCallback(async () => {
    if (userId) await load(userId);
  }, [userId, load]);

  // Session
  useEffect(() => {
    sb.auth.getSession().then(({ data }) => {
      setSession(data.session);
      if (!data.session) setStatus("signed-out");
    });
    const { data: sub } = sb.auth.onAuthStateChange((_event, s) => {
      setSession(s);
      if (!s) setStatus("signed-out");
    });
    return () => sub.subscription.unsubscribe();
  }, [sb]);

  useEffect(() => {
    if (userId) {
      setStatus("loading");
      load(userId);
    }
  }, [userId, load]);

  // Pick up the other person's changes when the app comes back to the foreground.
  useEffect(() => {
    const onVisible = () => {
      if (document.visibilityState === "visible" && userId && status === "ready") load(userId);
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => document.removeEventListener("visibilitychange", onVisible);
  }, [userId, status, load]);

  const hid = household?.id;

  const setMeals = useCallback(
    async (recipeIds: string[]) => {
      if (!nextPlan) return;
      const before = nextPlan;
      const keep = before.meals.filter((m) => recipeIds.includes(m.recipe_id));
      const added = recipeIds.filter((id) => !before.meals.some((m) => m.recipe_id === id));
      const optimistic: PlanMeal[] = [
        ...keep,
        ...added.map((recipe_id, i) => ({ id: `tmp-${recipe_id}`, recipe_id, position: keep.length + i, cooked_at: null })),
      ];
      setNextPlan({ ...before, meals: optimistic });

      const removed = before.meals.filter((m) => !recipeIds.includes(m.recipe_id));
      const ops = [];
      if (removed.length) ops.push(sb.from("plan_meals").delete().in("id", removed.map((m) => m.id)));
      if (added.length)
        ops.push(
          sb
            .from("plan_meals")
            .insert(added.map((recipe_id, i) => ({ plan_id: before.id, recipe_id, position: keep.length + i })))
            .select("id, recipe_id, position, cooked_at"),
        );
      const results = await Promise.all(ops);
      const err = results.find((r) => r.error)?.error;
      if (err) {
        setNextPlan(before);
        fail("Couldn’t update the plan. Check your connection and try again.", err);
        return;
      }
      const inserted = (results.find((r) => "data" in r && Array.isArray(r.data))?.data ?? []) as PlanMeal[];
      setNextPlan((p) =>
        p ? { ...p, meals: [...keep, ...inserted].sort((a, b) => a.position - b.position) } : p,
      );
    },
    [nextPlan, sb, fail],
  );

  const toggleMeal = useCallback(
    async (recipeId: string) => {
      if (!nextPlan) return;
      const ids = nextPlan.meals.map((m) => m.recipe_id);
      await setMeals(ids.includes(recipeId) ? ids.filter((x) => x !== recipeId) : [...ids, recipeId]);
    },
    [nextPlan, setMeals],
  );

  const setCooked = useCallback(
    async (planMealId: string, cooked: boolean) => {
      const cooked_at = cooked ? new Date().toISOString() : null;
      const patch = (p: Plan | null) =>
        p ? { ...p, meals: p.meals.map((m) => (m.id === planMealId ? { ...m, cooked_at } : m)) } : p;
      setCurrentPlan(patch);
      const { error: e } = await sb.from("plan_meals").update({ cooked_at }).eq("id", planMealId);
      if (e) fail("Couldn’t save that. Try again.", e);
    },
    [sb, fail],
  );

  const rate = useCallback(
    async (recipeId: string, stars: number, notes: string) => {
      if (!hid || !userId) return;
      const row = { household_id: hid, recipe_id: recipeId, user_id: userId, stars, notes: notes.trim() || null, updated_at: new Date().toISOString() };
      setRatings((rs) => [...rs.filter((r) => !(r.recipe_id === recipeId && r.user_id === userId)), row]);
      const { error: e } = await sb.from("ratings").upsert(row);
      if (e) fail("Couldn’t save your rating. Try again.", e);
      else showToast("Rating saved");
    },
    [hid, userId, sb, fail, showToast],
  );

  const savePantry = useCallback(
    async (item: PantryItem) => {
      if (!hid) return;
      setPantry((ps) => [...ps.filter((p) => p.ingredient_id !== item.ingredient_id), item]);
      const { error: e } = await sb.from("pantry_items").upsert({ ...item, household_id: hid, updated_at: new Date().toISOString() });
      if (e) fail("Couldn’t update the pantry. Try again.", e);
    },
    [hid, sb, fail],
  );

  const removePantry = useCallback(
    async (ingredientId: string) => {
      if (!hid) return;
      setPantry((ps) => ps.filter((p) => p.ingredient_id !== ingredientId));
      const { error: e } = await sb.from("pantry_items").delete().eq("household_id", hid).eq("ingredient_id", ingredientId);
      if (e) fail("Couldn’t update the pantry. Try again.", e);
    },
    [hid, sb, fail],
  );

  const saveProduct = useCallback(
    async (option: ProductOption) => {
      if (!hid) return;
      setProducts((ps) => [
        ...ps.filter((p) => !(p.ingredient_id === option.ingredient_id && p.walmart_item_id === option.walmart_item_id)),
        option,
      ]);
      const { error: e } = await sb.from("product_mappings").upsert({ ...option, household_id: hid });
      if (e) fail("Couldn’t save that product. Try again.", e);
    },
    [hid, sb, fail],
  );

  const updateProducts = useCallback(
    async (options: ProductOption[]) => {
      if (!hid || options.length === 0) return;
      const key = (p: ProductOption) => `${p.ingredient_id}|${p.walmart_item_id}`;
      const byKey = new Map(options.map((o) => [key(o), o]));
      setProducts((ps) => ps.map((p) => byKey.get(key(p)) ?? p));
      const { error: e } = await sb.from("product_mappings").upsert(options.map((o) => ({ ...o, household_id: hid })));
      if (e) fail("Couldn’t save refreshed prices.", e);
    },
    [hid, sb, fail],
  );

  const removeProduct = useCallback(
    async (ingredientId: string, itemId: string) => {
      if (!hid) return;
      setProducts((ps) => ps.filter((p) => !(p.ingredient_id === ingredientId && p.walmart_item_id === itemId)));
      const { error: e } = await sb
        .from("product_mappings")
        .delete()
        .eq("household_id", hid)
        .eq("ingredient_id", ingredientId)
        .eq("walmart_item_id", itemId);
      if (e) fail("Couldn’t remove that product. Try again.", e);
    },
    [hid, sb, fail],
  );

  const toggleSkip = useCallback(
    (ingredientId: string) => {
      setSkip((s) => {
        const next = new Set(s);
        if (next.has(ingredientId)) next.delete(ingredientId);
        else next.add(ingredientId);
        try {
          if (nextPlan) localStorage.setItem(`skip:${nextPlan.id}`, JSON.stringify([...next]));
        } catch {}
        return next;
      });
    },
    [nextPlan],
  );

  const recipeIds = useMemo(() => nextPlan?.meals.map((m) => m.recipe_id) ?? [], [nextPlan]);
  const list = useMemo(() => buildGroceryList({ recipeIds, pantry, products, skip }), [recipeIds, pantry, products, skip]);

  const placeOrder = useCallback(async () => {
    if (!hid || !nextPlan) return;
    const updates = pantryAfterOrder(list, pantry);
    const now = new Date().toISOString();
    const results = await Promise.all([
      updates.length
        ? sb.from("pantry_items").upsert(updates.map((u) => ({ ...u, household_id: hid, updated_at: now })))
        : Promise.resolve({ error: null }),
      sb.from("plans").update({ status: "ordered", ordered_at: now }).eq("id", nextPlan.id),
    ]);
    const err = results.find((r) => r.error)?.error;
    if (err) {
      fail("Couldn’t mark the order. Try again.", err);
      return;
    }
    try {
      localStorage.removeItem(`skip:${nextPlan.id}`);
    } catch {}
    showToast("Order saved. Leftovers added to Kitchen.");
    await reload();
  }, [hid, nextPlan, list, pantry, sb, fail, showToast, reload]);

  const updateHousehold = useCallback(
    async (patch: Partial<Pick<Household, "name" | "meals_per_week">>) => {
      if (!household) return;
      setHousehold({ ...household, ...patch });
      const { error: e } = await sb.from("households").update(patch).eq("id", household.id);
      if (e) fail("Couldn’t save that setting.", e);
    },
    [household, sb, fail],
  );

  const createHousehold = useCallback(
    async (householdName: string, memberName: string) => {
      const { error: e } = await sb.rpc("create_household", { household_name: householdName, member_name: memberName });
      if (e) throw new Error(e.message);
      await reload();
    },
    [sb, reload],
  );

  const joinHousehold = useCallback(
    async (code: string, memberName: string) => {
      const { error: e } = await sb.rpc("join_household", { code, member_name: memberName });
      if (e) throw new Error(e.message.includes("No household") ? "No household uses that code. Check it and try again." : e.message);
      await reload();
    },
    [sb, reload],
  );

  const signOut = useCallback(async () => {
    await sb.auth.signOut();
    setHousehold(null);
    setStatus("signed-out");
  }, [sb]);

  const averageStars = useMemo(() => {
    const sums = new Map<string, { s: number; n: number }>();
    for (const r of ratings) {
      const e = sums.get(r.recipe_id) ?? { s: 0, n: 0 };
      sums.set(r.recipe_id, { s: e.s + r.stars, n: e.n + 1 });
    }
    return new Map([...sums].map(([k, { s, n }]) => [k, s / n]));
  }, [ratings]);

  const recentlyCooked = useMemo(() => new Set(currentPlan?.meals.map((m) => m.recipe_id) ?? []), [currentPlan]);

  const memberName = useCallback(
    (uid: string) => {
      if (uid === userId) return "You";
      return members.find((m) => m.user_id === uid)?.display_name || "Partner";
    },
    [members, userId],
  );

  const value: AppState = {
    status,
    error,
    session,
    userId,
    household,
    members,
    nextPlan,
    currentPlan,
    ratings,
    pantry,
    products,
    skip,
    list,
    averageStars,
    recentlyCooked,
    memberName,
    toast,
    reload,
    showToast,
    toggleMeal,
    setMeals,
    setCooked,
    rate,
    savePantry,
    removePantry,
    saveProduct,
    removeProduct,
    updateProducts,
    toggleSkip,
    placeOrder,
    updateHousehold,
    createHousehold,
    joinHousehold,
    signOut,
  };

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
