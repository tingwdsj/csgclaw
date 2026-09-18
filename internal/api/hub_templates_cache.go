package api

import (
	"context"
	"net/http"
	"sync"
	"time"

	"golang.org/x/sync/singleflight"

	hub "csgclaw/internal/template"
)

// The remote template list changes only when somebody publishes, which is rare.
// Re-fetching it on every open cost several seconds each time and, worse, those
// seconds were spent with the page blank.
const hubTemplatesCacheTTL = 5 * time.Minute

// hubTemplatesCache holds the last successful template listing.
//
// It lives on the Handler rather than on the store because the store is rebuilt
// per request (the registry and its token depend on who is asking), so a cache
// down there would never survive to be read.
type hubTemplatesCache struct {
	group   singleflight.Group
	mu      sync.Mutex
	entries map[string]hubTemplatesCacheEntry
}

type hubTemplatesCacheEntry struct {
	expiresAt time.Time
	items     []hub.Template
}

func (c *hubTemplatesCache) lookup(key string) ([]hub.Template, bool) {
	c.mu.Lock()
	defer c.mu.Unlock()
	entry, ok := c.entries[key]
	if !ok || time.Now().After(entry.expiresAt) {
		return nil, false
	}
	return entry.items, true
}

func (c *hubTemplatesCache) store(key string, items []hub.Template) {
	c.mu.Lock()
	defer c.mu.Unlock()
	if c.entries == nil {
		c.entries = map[string]hubTemplatesCacheEntry{}
	}
	c.entries[key] = hubTemplatesCacheEntry{
		expiresAt: time.Now().Add(hubTemplatesCacheTTL),
		items:     items,
	}
}

// load returns the cached listing, or fetches it once.
//
// Two things matter beyond the caching. Requests arriving together share one
// fetch — switching tabs fires several at once, and without this they would all
// go to the network. And the fetch runs detached from the caller's context: the
// page navigates away, cancels, and the listing used to die with it, so the
// cache never filled and every visit paid full price again.
func (c *hubTemplatesCache) load(
	ctx context.Context,
	key string,
	fetch func(context.Context) ([]hub.Template, error),
) ([]hub.Template, error) {
	if items, ok := c.lookup(key); ok {
		return items, nil
	}

	value, err, _ := c.group.Do(key, func() (any, error) {
		// Another caller may have filled the cache while this one queued.
		if items, ok := c.lookup(key); ok {
			return items, nil
		}
		items, fetchErr := fetch(context.WithoutCancel(ctx))
		if fetchErr != nil {
			// Failures are not cached: the next attempt should try again.
			return nil, fetchErr
		}
		c.store(key, items)
		return items, nil
	})
	if err != nil {
		return nil, err
	}
	return value.([]hub.Template), nil
}

// Signed-in and anonymous callers can be shown different templates, so they do
// not share an entry.
func hubTemplatesCacheKey(r *http.Request) string {
	if status, err := appAuthStatus(r); err == nil && status.Authenticated {
		return "authenticated"
	}
	return "anonymous"
}
