#pragma once
// ============================================================================
//  lru_cache.h  ─  Thread-safe, capacity-bounded O(1) LRU Cache
//
//  DROP-IN REPLACEMENT FOR:
//    std::unordered_map<std::string, std::string> l1_cache;
//    std::shared_mutex                            l1_mutex;
//
//  WHY THE ORIGINAL BREAKS UNDER LOAD
//  ────────────────────────────────────────────────────────────────────────────
//  Problem A — Memory unbounded:
//    unordered_map grows forever.  With 1M unique gateway tokens each storing
//    ~2 KB of config JSON → 2 GB RAM consumed → OOM → process killed.
//
//  Problem B — shared_mutex is semantically wrong:
//    shared_mutex allows concurrent reads but exclusive writes.
//    LRU must WRITE (update recency) on EVERY READ (splice to front of list).
//    Holding a shared_lock while writing is a data race.
//    The only safe mutex here is exclusive — this LRUCache uses std::mutex.
//
//  HOW THIS WORKS
//  ────────────────────────────────────────────────────────────────────────────
//  Data structure: std::list<pair<K,V>> + std::unordered_map<K, list::iterator>
//    list  → tracks recency: front = MRU, back = LRU
//    map   → O(1) lookup by key → returns iterator into list
//
//  get(key):
//    1. map.find(key)               O(1)
//    2. list.splice(begin, iter)    O(1) — moves node to front, no allocation
//    3. return value
//
//  put(key, value):
//    1. map.find(key):
//       - Found: update value, splice to front            O(1)
//       - Not found + full: erase back node from map+list O(1)
//    2. list.emplace_front(key, value)                    O(1)
//    3. map[key] = list.begin()                           O(1)
//
//  erase(key): map.find → list.erase → map.erase          O(1)
//
//  MEMORY: 10,000 entries × ~2 KB = 20 MB max.  Bounded.  Safe.
// ============================================================================
#include <list>
#include <unordered_map>
#include <mutex>
#include <cstddef>

template<typename K, typename V>
class LRUCache {
public:
    explicit LRUCache(std::size_t capacity) : cap_(capacity) {}

    // Thread-safe get.  Returns true + copies value if key exists.
    // Updates recency (moves entry to front = MRU).
    bool get(const K& key, V& out) {
        std::lock_guard<std::mutex> lk(mu_);
        auto it = map_.find(key);
        if (it == map_.end()) return false;
        // Splice to front — O(1), no allocation, no copy
        list_.splice(list_.begin(), list_, it->second);
        out = it->second->second;
        return true;
    }

    // Thread-safe insert or update.  Evicts LRU entry when at capacity.
    void put(const K& key, V value) {
        std::lock_guard<std::mutex> lk(mu_);
        auto it = map_.find(key);
        if (it != map_.end()) {
            it->second->second = std::move(value);
            list_.splice(list_.begin(), list_, it->second);
            return;
        }
        if (list_.size() >= cap_) {
            // Evict least-recently-used (back of list)
            map_.erase(list_.back().first);
            list_.pop_back();
        }
        list_.emplace_front(key, std::move(value));
        map_[key] = list_.begin();
    }

    // Thread-safe removal (e.g. on /admin/invalidate-cache).
    void erase(const K& key) {
        std::lock_guard<std::mutex> lk(mu_);
        auto it = map_.find(key);
        if (it == map_.end()) return;
        list_.erase(it->second);
        map_.erase(it);
    }

    std::size_t size() const {
        std::lock_guard<std::mutex> lk(mu_);
        return map_.size();
    }

    std::size_t capacity() const { return cap_; }

private:
    using List = std::list<std::pair<K, V>>;
    using Map  = std::unordered_map<K, typename List::iterator>;

    const std::size_t cap_;
    List              list_;   // front = MRU, back = LRU
    Map               map_;
    mutable std::mutex mu_;
};
