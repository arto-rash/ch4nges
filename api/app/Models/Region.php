<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

#[Fillable(['slug', 'name', 'country', 'kind', 'bounds', 'summary', 'is_demo'])]
class Region extends Model
{
    protected function casts(): array
    {
        return ['bounds' => 'array', 'is_demo' => 'boolean'];
    }

    public function wells(): HasMany
    {
        return $this->hasMany(Well::class);
    }

    public function sheets(): HasMany
    {
        return $this->hasMany(MapSheet::class);
    }
}
