using KolapataPay.Application.Ports;

namespace KolapataPay.Infrastructure.Pool;

/// <summary>
/// The ledger connection pool as a fully async gate: acquiring never blocks a
/// thread-pool thread, so a burst of waiting requests cannot starve the server.
/// Size is runtime-changeable (see IConfigStore). A waiter that times out (or
/// whose client disconnects) gives its slot back if one was handed to it.
/// </summary>
public sealed class LedgerPool : ILedgerPool
{
    private readonly object _gate = new();
    private int _max;
    private int _inUse;
    private readonly Queue<Waiter> _waiters = new();

    public LedgerPool(int maxConnections)
    {
        if (maxConnections < 1) throw new ArgumentOutOfRangeException(nameof(maxConnections));
        _max = maxConnections;
    }

    public int MaxConnections { get { lock (_gate) return _max; } }
    public int InUse { get { lock (_gate) return _inUse; } }

    public void Resize(int maxConnections)
    {
        if (maxConnections < 1) throw new ArgumentOutOfRangeException(nameof(maxConnections));
        List<Waiter>? admitted = null;
        lock (_gate)
        {
            _max = maxConnections;
            // Growing the pool admits waiting requests immediately.
            while (_inUse < _max && TryTakeLiveWaiter(out var w))
            {
                _inUse++;
                (admitted ??= []).Add(w);
            }
        }
        if (admitted is not null)
            foreach (var w in admitted) w.Tcs.TrySetResult(true);
    }

    public async Task<IDisposable> AcquireAsync(TimeSpan timeout, CancellationToken ct = default)
    {
        Waiter? waiter;
        lock (_gate)
        {
            if (_inUse < _max)
            {
                _inUse++;
                return new Releaser(this);
            }
            waiter = new Waiter();
            _waiters.Enqueue(waiter);
        }

        try
        {
            await waiter.Tcs.Task.WaitAsync(timeout, ct).ConfigureAwait(false);
        }
        catch (TimeoutException)
        {
            lock (_gate) { waiter.Cancelled = true; }
            if (waiter.Tcs.Task.IsCompletedSuccessfully)
                Release(); // a slot was handed to us just as we timed out: give it back
            throw new TimeoutException("Ledger connection pool exhausted.");
        }
        catch (OperationCanceledException)
        {
            lock (_gate) { waiter.Cancelled = true; }
            if (waiter.Tcs.Task.IsCompletedSuccessfully)
                Release();
            throw;
        }

        if (ct.IsCancellationRequested)
        {
            Release();
            ct.ThrowIfCancellationRequested();
        }
        return new Releaser(this);
    }

    private void Release()
    {
        Waiter? next = null;
        lock (_gate)
        {
            while (_waiters.Count > 0)
            {
                var w = _waiters.Dequeue();
                if (!w.Cancelled) { next = w; break; }
            }
            // If a waiter takes the slot, _inUse stays the same: the slot changes hands.
            if (next is null) _inUse--;
        }
        next?.Tcs.TrySetResult(true);
    }

    private bool TryTakeLiveWaiter(out Waiter waiter)
    {
        while (_waiters.Count > 0)
        {
            var w = _waiters.Dequeue();
            if (!w.Cancelled) { waiter = w; return true; }
        }
        waiter = null!;
        return false;
    }

    private sealed class Waiter
    {
        public TaskCompletionSource<bool> Tcs { get; } = new(TaskCreationOptions.RunContinuationsAsynchronously);
        public bool Cancelled;
    }

    private sealed class Releaser : IDisposable
    {
        private readonly LedgerPool _pool;
        private bool _done;
        public Releaser(LedgerPool pool) => _pool = pool;
        public void Dispose()
        {
            if (_done) return;
            _done = true;
            _pool.Release();
        }
    }
}
