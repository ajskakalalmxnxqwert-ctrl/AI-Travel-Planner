import { useState, useEffect, useCallback } from "react";
import type { PackingListResponse, PackingItem } from "@workspace/api-client-react";
import { generateId } from "@/lib/utils";

const STORAGE_KEY = "travel_packing_list_current";

export function usePackingStore() {
  const [list, setList] = useState<PackingListResponse | null>(null);
  const [isLoaded, setIsLoaded] = useState(false);

  // Load from local storage on mount
  useEffect(() => {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored) {
      try {
        setList(JSON.parse(stored));
      } catch (e) {
        console.error("Failed to parse stored list", e);
      }
    }
    setIsLoaded(true);
  }, []);

  // Save to local storage whenever list changes
  useEffect(() => {
    if (isLoaded) {
      if (list) {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
      } else {
        localStorage.removeItem(STORAGE_KEY);
      }
    }
  }, [list, isLoaded]);

  const setNewList = useCallback((newList: PackingListResponse) => {
    // Add unique IDs to items if they don't have them
    const listWithIds = {
      ...newList,
      categories: newList.categories.map((cat) => ({
        ...cat,
        id: cat.id || generateId(),
        items: cat.items.map((item) => ({
          ...item,
          id: item.id || generateId(),
          checked: item.checked || false,
        })),
      })),
    };
    setList(listWithIds);
  }, []);

  const clearList = useCallback(() => {
    setList(null);
  }, []);

  const toggleItem = useCallback((categoryId: string, itemId: string) => {
    setList((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        categories: prev.categories.map((cat) => {
          if (cat.id !== categoryId && cat.name !== categoryId) return cat; // fallback to name matching just in case
          return {
            ...cat,
            items: cat.items.map((item) =>
              item.id === itemId ? { ...item, checked: !item.checked } : item
            ),
          };
        }),
      };
    });
  }, []);

  const updateItemQuantity = useCallback((categoryId: string, itemId: string, quantity: number) => {
    if (quantity < 1) return;
    setList((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        categories: prev.categories.map((cat) => {
          if (cat.id !== categoryId && cat.name !== categoryId) return cat;
          return {
            ...cat,
            items: cat.items.map((item) =>
              item.id === itemId ? { ...item, quantity } : item
            ),
          };
        }),
      };
    });
  }, []);

  const deleteItem = useCallback((categoryId: string, itemId: string) => {
    setList((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        categories: prev.categories.map((cat) => {
          if (cat.id !== categoryId && cat.name !== categoryId) return cat;
          return {
            ...cat,
            items: cat.items.filter((item) => item.id !== itemId),
          };
        }),
      };
    });
  }, []);

  const addCustomItem = useCallback((categoryId: string, name: string, quantity: number = 1) => {
    if (!name.trim()) return;
    
    const newItem: PackingItem = {
      id: `custom-${generateId()}`,
      name: name.trim(),
      quantity,
      category: categoryId,
      checked: false,
    };

    setList((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        categories: prev.categories.map((cat) => {
          if (cat.id !== categoryId && cat.name !== categoryId) return cat;
          return {
            ...cat,
            items: [...cat.items, newItem],
          };
        }),
      };
    });
  }, []);

  const getStats = useCallback(() => {
    if (!list) return { total: 0, packed: 0, percentage: 0 };
    
    let total = 0;
    let packed = 0;
    
    list.categories.forEach(cat => {
      cat.items.forEach(item => {
        total++;
        if (item.checked) packed++;
      });
    });
    
    return {
      total,
      packed,
      percentage: total === 0 ? 0 : Math.round((packed / total) * 100)
    };
  }, [list]);

  return {
    list,
    isLoaded,
    setNewList,
    clearList,
    toggleItem,
    updateItemQuantity,
    deleteItem,
    addCustomItem,
    getStats,
  };
}
