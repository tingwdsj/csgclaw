package api

import (
	"context"
	"errors"
	"sync"
	"sync/atomic"
	"testing"
	"time"

	hub "csgclaw/internal/template"
)

func TestCacheServesASecondCallWithoutFetching(t *testing.T) {
	// The whole point: reopening the template view should not go back to the
	// network and make the user wait again.
	cache := &hubTemplatesCache{}
	var calls int32
	fetch := func(context.Context) ([]hub.Template, error) {
		atomic.AddInt32(&calls, 1)
		return []hub.Template{{ID: "alpha"}}, nil
	}

	first, err := cache.load(context.Background(), "k", fetch)
	if err != nil {
		t.Fatalf("first load: %v", err)
	}
	second, err := cache.load(context.Background(), "k", fetch)
	if err != nil {
		t.Fatalf("second load: %v", err)
	}

	if got := atomic.LoadInt32(&calls); got != 1 {
		t.Fatalf("fetch called %d times, want 1", got)
	}
	if len(first) != 1 || len(second) != 1 || second[0].ID != "alpha" {
		t.Fatalf("unexpected results: first=%+v second=%+v", first, second)
	}
}

func TestCacheKeysDoNotShareEntries(t *testing.T) {
	// Signed-in and anonymous callers can be shown different templates.
	cache := &hubTemplatesCache{}
	var calls int32
	fetch := func(context.Context) ([]hub.Template, error) {
		atomic.AddInt32(&calls, 1)
		return nil, nil
	}

	if _, err := cache.load(context.Background(), "authenticated", fetch); err != nil {
		t.Fatal(err)
	}
	if _, err := cache.load(context.Background(), "anonymous", fetch); err != nil {
		t.Fatal(err)
	}

	if got := atomic.LoadInt32(&calls); got != 2 {
		t.Fatalf("fetch called %d times, want 2 (one per key)", got)
	}
}

func TestCacheDoesNotStoreFailures(t *testing.T) {
	// A failure that got cached would outlive the problem that caused it.
	cache := &hubTemplatesCache{}
	var calls int32
	fetch := func(context.Context) ([]hub.Template, error) {
		atomic.AddInt32(&calls, 1)
		return nil, errors.New("remote is down")
	}

	for i := 0; i < 2; i++ {
		if _, err := cache.load(context.Background(), "k", fetch); err == nil {
			t.Fatal("load() returned no error, want the fetch failure")
		}
	}

	if got := atomic.LoadInt32(&calls); got != 2 {
		t.Fatalf("fetch called %d times, want 2 (failures are not cached)", got)
	}
}

func TestCacheSurvivesTheCallersCancellation(t *testing.T) {
	// The page navigates away and cancels its request. The listing still has to
	// land in the cache, or the next visit pays full price again — which is how
	// this behaved before the fetch was detached from the caller's context.
	cache := &hubTemplatesCache{}
	fetch := func(ctx context.Context) ([]hub.Template, error) {
		if err := ctx.Err(); err != nil {
			return nil, err
		}
		return []hub.Template{{ID: "alpha"}}, nil
	}

	ctx, cancel := context.WithCancel(context.Background())
	items, err := cache.load(ctx, "k", fetch)
	if err != nil {
		t.Fatalf("load: %v", err)
	}
	cancel()

	// A cancelled context cannot corrupt what was already stored.
	if len(items) != 1 {
		t.Fatalf("load() returned %d items, want 1", len(items))
	}
	var calls int32
	again, err := cache.load(context.Background(), "k", func(context.Context) ([]hub.Template, error) {
		atomic.AddInt32(&calls, 1)
		return nil, nil
	})
	if err != nil {
		t.Fatalf("second load: %v", err)
	}
	if got := atomic.LoadInt32(&calls); got != 0 {
		t.Fatalf("second load fetched %d times, want 0 (should be cached)", got)
	}
	if len(again) != 1 || again[0].ID != "alpha" {
		t.Fatalf("second load = %+v, want the cached listing", again)
	}
}

func TestCacheFetchesOnceForCallersArrivingTogether(t *testing.T) {
	// Switching tabs fires several of these at once; they should share one trip.
	cache := &hubTemplatesCache{}
	var calls int32
	release := make(chan struct{})
	fetch := func(context.Context) ([]hub.Template, error) {
		atomic.AddInt32(&calls, 1)
		<-release
		return []hub.Template{{ID: "alpha"}}, nil
	}

	var wg sync.WaitGroup
	for i := 0; i < 5; i++ {
		wg.Add(1)
		go func() {
			defer wg.Done()
			if _, err := cache.load(context.Background(), "k", fetch); err != nil {
				t.Errorf("load: %v", err)
			}
		}()
	}

	// Let the first fetch start, then let them all through.
	time.Sleep(20 * time.Millisecond)
	close(release)
	wg.Wait()

	if got := atomic.LoadInt32(&calls); got != 1 {
		t.Fatalf("fetch called %d times, want 1", got)
	}
}
