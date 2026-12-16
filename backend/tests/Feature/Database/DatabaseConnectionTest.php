<?php

use Illuminate\Support\Facades\DB;
use Tests\TestCase;

class DatabaseConnectionTest extends TestCase {
    public function test_db_connection_success(): void{
        $con = DB::connection();

        $this->assertNotNull($con->getPdo());
        $this->assertContains(
            $con->getDriverName(),
            ['pgsql']
        );
    }
}
