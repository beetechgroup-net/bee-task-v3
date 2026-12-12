package net.beetechgroup.beetask.interfaceadapters.controllers.task;

import jakarta.enterprise.context.ApplicationScoped;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import java.util.function.Supplier;

/**
 * In-memory idempotency cache for offline-first client mutations.
 * Prevents duplicate execution when the client retries a request with the same X-Client-Mutation-Id.
 */
@ApplicationScoped
public class IdempotencyService {

    private static final int MAX_ENTRIES = 10_000;
    private final Map<String, CreateTaskResponse> cache = new ConcurrentHashMap<>();

    public CreateTaskResponse executeIdempotent(String mutationId, Supplier<CreateTaskResponse> action) {
        if (mutationId == null || mutationId.isBlank()) {
            return action.get();
        }
        CreateTaskResponse cached = cache.get(mutationId);
        if (cached != null) {
            return cached;
        }
        CreateTaskResponse result = action.get();
        if (cache.size() >= MAX_ENTRIES) {
            cache.clear();
        }
        cache.putIfAbsent(mutationId, result);
        return result;
    }
}
