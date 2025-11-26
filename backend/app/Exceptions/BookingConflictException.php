<?php

namespace App\Exceptions;

use Exception;

class BookingConflictException extends Exception
{
    /**
     * Create a new BookingConflictException instance.
     *
     * @param string $message
     */
    public function __construct(string $message = 'Възникна конфликт при резервацията')
    {
        parent::__construct($message);
    }
}
