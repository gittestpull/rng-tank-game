export class ObjectPool<T> {
    private pool: T[] = [];
    private factory: () => T;
    private resetFn: (obj: T) => void;

    constructor(factory: () => T, resetFn: (obj: T) => void, initialSize: number = 0) {
        this.factory = factory;
        this.resetFn = resetFn;

        for (let i = 0; i < initialSize; i++) {
            this.pool.push(this.factory());
        }
    }

    public get(): T {
        if (this.pool.length > 0) {
            const obj = this.pool.pop()!;
            // Reset logic is usually handled by the caller or specialized method, due to varied arguments.
            // But we can call a basic clear here.
            return obj;
        }
        return this.factory();
    }

    public return(obj: T): void {
        this.resetFn(obj);
        this.pool.push(obj);
    }

    public get size(): number {
        return this.pool.length;
    }
}
