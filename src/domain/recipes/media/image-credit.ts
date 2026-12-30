import { Chars, fail, Numbers, ok, Patterns, type Result, ValueObject } from '@shared-kernel/core';
import { DiagnosticMessage, FailureField } from '@core/failure/diagnostic-message';
import { ValidationFailure } from '@core/failure';

interface ImageCreditValue {
  readonly author: string;
  readonly license: string;
  readonly url: string;
}

/**
 * Who took a recipe's cover photo, under which licence, and where it was found.
 *
 * @remarks
 * - **What it is for.** Recipely Kitchen photos come from open collections
 *   (CC0, public domain, CC BY / BY-SA); the licence asks for the credit line
 *   under the cover, and the line links to the source page.
 * - **Validated once, here.** The link opens outside the app, so only an
 *   `http(s)` address gets in, and a credit missing its author or licence is
 *   no credit at all — the cover then simply shows none.
 * - **The licence is the server's own spelling** (`CC-BY-4.0`), shown as is.
 */
export class ImageCredit extends ValueObject<ImageCreditValue> {
  private constructor(value: ImageCreditValue) {
    super(value);
  }

  static create(author: string, license: string, url: string): Result<ImageCredit, ValidationFailure> {
    const value = { author: author.trim(), license: license.trim(), url: url.trim() };
    if (
      value.author.length === Numbers.zero ||
      value.license.length === Numbers.zero ||
      !Patterns.httpUrl.test(value.url)
    ) {
      return fail(new ValidationFailure(DiagnosticMessage.entity.recipe.imageCreditIncomplete, FailureField.imageCredit));
    }
    return ok(new ImageCredit(value));
  }

  get author(): string {
    return this.value.author;
  }

  get license(): string {
    return this.value.license;
  }

  get url(): string {
    return this.value.url;
  }

  override equals(other: ValueObject<ImageCreditValue>): boolean {
    return (
      this.value.author === other.value.author &&
      this.value.license === other.value.license &&
      this.value.url === other.value.url
    );
  }

  override toString(): string {
    return [this.value.author, this.value.license].join(Chars.space);
  }
}
