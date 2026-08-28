<?php

namespace RedaxoRemote;

/**
 * Encrypted-at-rest CRUD store for managed REDAXO instance profiles.
 * Small dataset (tens of entries at most) — re-encrypting the whole
 * array on every write keeps this simple and is fine at that scale.
 */
class InstanceStore
{
    private const FILE = 'instances.json.enc';

    /** @var Instance[]|null */
    private static ?array $cache = null;

    /** @return Instance[] */
    public static function all(): array
    {
        return self::load();
    }

    public static function find(string $id): ?Instance
    {
        foreach (self::load() as $instance) {
            if ($instance->id === $id) {
                return $instance;
            }
        }
        return null;
    }

    public static function create(string $name, string $baseUrl, string $token, string $notes, string $color): Instance
    {
        $now = gmdate('c');
        $instance = new Instance(
            id: 'inst_' . bin2hex(random_bytes(6)),
            name: $name,
            baseUrl: rtrim($baseUrl, '/'),
            token: $token,
            notes: $notes,
            color: $color !== '' ? $color : '#4b9ad9',
            createdAt: $now,
            updatedAt: $now,
        );

        $all = self::load();
        $all[] = $instance;
        self::persist($all);

        return $instance;
    }

    /**
     * @param array{name?:string,base_url?:string,token?:string,notes?:string,color?:string} $changes
     * Empty/omitted 'token' means "keep existing token".
     */
    public static function update(string $id, array $changes): ?Instance
    {
        $all = self::load();
        $updated = null;

        foreach ($all as $instance) {
            if ($instance->id !== $id) {
                continue;
            }
            if (isset($changes['name']) && '' !== $changes['name']) {
                $instance->name = $changes['name'];
            }
            if (isset($changes['base_url']) && '' !== $changes['base_url']) {
                $instance->baseUrl = rtrim($changes['base_url'], '/');
            }
            if (!empty($changes['token'])) {
                $instance->token = $changes['token'];
            }
            if (array_key_exists('notes', $changes)) {
                $instance->notes = (string) $changes['notes'];
            }
            if (!empty($changes['color'])) {
                $instance->color = $changes['color'];
            }
            $instance->updatedAt = gmdate('c');
            $updated = $instance;
        }

        if (null !== $updated) {
            self::persist($all);
        }

        return $updated;
    }

    public static function delete(string $id): bool
    {
        $all = self::load();
        $filtered = array_values(array_filter($all, static fn (Instance $i) => $i->id !== $id));

        if (count($filtered) === count($all)) {
            return false;
        }

        self::persist($filtered);
        return true;
    }

    /** @return Instance[] */
    private static function load(): array
    {
        if (null !== self::$cache) {
            return self::$cache;
        }

        $path = self::path();
        if (!is_file($path)) {
            return self::$cache = [];
        }

        $key = Crypto::ensureKey();
        $encrypted = file_get_contents($path);
        if (false === $encrypted || '' === $encrypted) {
            return self::$cache = [];
        }

        $json = Crypto::decrypt($encrypted, $key);
        $data = json_decode($json, true);
        if (!is_array($data)) {
            throw new \RuntimeException('Instanz-Speicher ist beschädigt.');
        }

        return self::$cache = array_map([Instance::class, 'fromArray'], $data);
    }

    /** @param Instance[] $instances */
    private static function persist(array $instances): void
    {
        $key = Crypto::ensureKey();
        $json = json_encode(array_map(static fn (Instance $i) => $i->toArray(), $instances), JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE);
        $encrypted = Crypto::encrypt($json, $key);

        $path = self::path();
        $tmp = $path . '.tmp' . bin2hex(random_bytes(4));
        file_put_contents($tmp, $encrypted, LOCK_EX);
        chmod($tmp, 0600);
        rename($tmp, $path);

        self::$cache = array_values($instances);
    }

    private static function path(): string
    {
        return Config::dataDir() . '/' . self::FILE;
    }
}
