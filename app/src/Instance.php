<?php

namespace RedaxoRemote;

class Instance
{
    public function __construct(
        public string $id,
        public string $name,
        public string $baseUrl,
        public string $token,
        public string $notes,
        public string $color,
        public string $createdAt,
        public string $updatedAt,
    ) {
    }

    public static function fromArray(array $data): self
    {
        return new self(
            id: (string) ($data['id'] ?? ''),
            name: (string) ($data['name'] ?? ''),
            baseUrl: (string) ($data['base_url'] ?? ''),
            token: (string) ($data['token'] ?? ''),
            notes: (string) ($data['notes'] ?? ''),
            color: (string) ($data['color'] ?? '#4b9ad9'),
            createdAt: (string) ($data['created_at'] ?? ''),
            updatedAt: (string) ($data['updated_at'] ?? ''),
        );
    }

    public function toArray(): array
    {
        return [
            'id' => $this->id,
            'name' => $this->name,
            'base_url' => $this->baseUrl,
            'token' => $this->token,
            'notes' => $this->notes,
            'color' => $this->color,
            'created_at' => $this->createdAt,
            'updated_at' => $this->updatedAt,
        ];
    }

    /** Public-facing shape: never exposes the raw token. */
    public function toPublicArray(): array
    {
        return [
            'id' => $this->id,
            'name' => $this->name,
            'base_url' => $this->baseUrl,
            'token_preview' => self::previewToken($this->token),
            'has_token' => '' !== $this->token,
            'notes' => $this->notes,
            'color' => $this->color,
            'created_at' => $this->createdAt,
            'updated_at' => $this->updatedAt,
        ];
    }

    private static function previewToken(string $token): string
    {
        $len = strlen($token);
        if ($len <= 8) {
            return str_repeat('•', max(0, $len));
        }
        return substr($token, 0, 4) . str_repeat('•', 6) . substr($token, -4);
    }
}
