// src/lib/domain/user/user.entity.ts

export interface UserPublicDto {
  id: string;
  name: string;
  username: string;
  avatarUrl: string | null;
  isPrivate: boolean;
}

export class User {
  constructor(
    readonly id: string,
    readonly name: string,
    readonly username: string,
    readonly email: string,
    readonly passwordHash: string,
    readonly avatarUrl: string | null,
    readonly isPrivate: boolean,
  ) {}

  toPublic(): UserPublicDto {
    return {
      id: this.id,
      name: this.name,
      username: this.username,
      avatarUrl: this.avatarUrl,
      isPrivate: this.isPrivate,
    };
  }

  toUpdate(
    data: Partial<{ name: string; avatarUrl: string | null; isPrivate: boolean }>,
  ): User {
    return new User(
      this.id,
      data.name ?? this.name,
      this.username,
      this.email,
      this.passwordHash,
      "avatarUrl" in data ? (data.avatarUrl ?? null) : this.avatarUrl,
      data.isPrivate ?? this.isPrivate,
    );
  }
}
