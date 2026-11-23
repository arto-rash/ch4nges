<?php

namespace Tests\Feature;

use App\Support\Flux;

class FluxTest extends Ch4ngesTestCase
{
    public function test_two_grams_an_hour_reaches_half_a_percent_in_about_two_minutes(): void
    {
        // Deck figure: 2 g/h fills a 20 L cap to 0.5 % methane in about 2 minutes.
        $rate = Flux::leakRate(20, 1.97, 2, 5002);

        $this->assertEqualsWithDelta(2.0, $rate, 0.02);
    }

    public function test_no_rise_means_no_leak_and_non_detect(): void
    {
        $this->assertSame(0.0, Flux::leakRate(20, 10, 2.0, 2.0));
        $this->assertSame('non_detect', Flux::screening(0.0, 0.0, 2.0, 2.0));
    }

    public function test_screening_groups(): void
    {
        $this->assertSame('detect', Flux::screening(0.4, 0.05, 500, 2));
        $this->assertSame('detect_high', Flux::screening(6.0, 0.1, 9000, 2));
        $this->assertSame('detect_high', Flux::screening(1.0, 0.7, 2000, 2));
    }

    public function test_incomplete_inputs_give_no_rate(): void
    {
        $this->assertNull(Flux::leakRate(null, 10, 2, 50));
        $this->assertNull(Flux::leakRate(20, 0, 2, 50));
    }
}
