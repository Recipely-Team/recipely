import type { KeyValueStoreInterface } from '@domain/storage/key-value-store-interface';
import { CharConstants, ValueConstants } from '@core/constants';
import { isObject } from '@core/guards/type-guards';
import type { SessionEndCounterInterface } from '@infrastructure/storage/session-end-counter-interface';
import type { RecipeDto } from '@infrastructure/recipes/dtos/recipe-dto';

/** A recipe as it was sent, and the language it was sent in. */
type RecipeCopy = RecipeDto & { readonly keptIn?: string };

const isCopy = (copy: unknown): copy is RecipeCopy => isObject(copy) && typeof copy['id'] === 'string';

/** About 4 KB a recipe: the whole slot stays under half a megabyte. */
const MAX_COPIES = 100;

/**
 * The recipes this device can open without a connection, as the API sent them:
 * the last ones opened, and the saved ones fetched ahead.
 *
 * @remarks
 * - **One slot for all of them**, so sign-out removes every copy with one key
 *   (`USER_SCOPED_STORAGE_KEYS`) — private recipes are among them.
 * - **Newest last**; past the limit the oldest go.
 * - **Writes queue**, because each one reads the slot, changes it and writes it back.
 * - **A recipe asked for before sign-out is not written after it** (`sameSession`): it may carry
 *   the last person's note, and the next one would find it here.
 * - **A copy in another language is no copy** (`missing`): after a switch the saved recipes are fetched again,
 *   or they would open in the old language in a kitchen with no signal.
 * - **Best effort**: a storage failure costs the copy, never the recipe on screen.
 */
export class RecipeCopyStore {
  private queue: Promise<void> = Promise.resolve();

  constructor(
    private readonly store: KeyValueStoreInterface,
    private readonly storageKey: string,
    private readonly sessions: SessionEndCounterInterface = { endedSessions: () => ValueConstants.zero },
    /** The language requests ask in now; take it before asking, like `sameSession`. */
    readonly language: () => string = () => CharConstants.empty,
  ) {}

  /** Take it before asking for a recipe; it answers false once that session has ended. */
  sameSession(): () => boolean {
    const started = this.sessions.endedSessions();
    return () => this.sessions.endedSessions() === started;
  }

  async find(id: string): Promise<RecipeDto | null> {
    return (await this.read()).find((copy) => copy.id === id) ?? null;
  }

  async missing(ids: readonly string[]): Promise<string[]> {
    const language = this.language();
    const held = new Set((await this.read()).filter((copy) => copy.keptIn === language).map((copy) => copy.id));
    return ids.filter((id) => !held.has(id));
  }

  save(dto: RecipeDto, isSession: () => boolean = this.sameSession(), keptIn: string = this.language()): Promise<void> {
    return this.change((copies) => [...copies.filter((copy) => copy.id !== dto.id), { ...dto, keptIn }].slice(-MAX_COPIES), isSession);
  }

  /** Keeps a held copy's note in step with the one just saved, so offline shows it too. */
  annotate(id: string, note: string | null): Promise<void> {
    return this.change((copies) =>
      copies.map((copy) => {
        if (copy.id !== id) return copy;
        const { myNote: _before, ...rest } = copy;
        return note === null ? rest : { ...rest, myNote: note };
      }),
    );
  }

  drop(id: string): Promise<void> {
    return this.change((copies) => copies.filter((copy) => copy.id !== id));
  }

  private change(next: (copies: readonly RecipeCopy[]) => readonly RecipeCopy[], isSession: () => boolean = this.sameSession()): Promise<void> {
    this.queue = this.queue.then(async () => {
      const changed = next(await this.read());
      if (isSession()) await this.store.setItem(this.storageKey, JSON.stringify(changed));
    });
    return this.queue;
  }

  private async read(): Promise<readonly RecipeCopy[]> {
    const read = await this.store.getItem(this.storageKey);
    if (!read.ok || read.value === null) return [];
    try {
      const stored: unknown = JSON.parse(read.value);
      return Array.isArray(stored) ? stored.filter(isCopy) : [];
    } catch {
      return [];
    }
  }
}
