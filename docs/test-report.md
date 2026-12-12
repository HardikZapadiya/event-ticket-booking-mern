# Test report

Generated 2026-12-12 in the AI assistant's sandbox (Node v22.23.5).

**Read this first.** Only the unit and frontend suites could run there. The sandbox had no MongoDB and
could not install Express or Mongoose, so the integration suite (backend/tests/integration) has **not been run**.
Replace this file with your own output after running the commands in the README.

## Backend unit tests (business rules, in-memory repositories)
```
# Subtest: delete removes an event
# Subtest: an event with bookings cannot be deleted
# Subtest: add seats increases availability
# Subtest: add seats rejects 0 and changes nothing
# Subtest: add seats rejects -1 and changes nothing
# Subtest: add seats rejects 1.5 and changes nothing
# Subtest: add seats rejects "10" and changes nothing
# Subtest: add seats rejects true and changes nothing
# Subtest: hashes differ per call but both verify
# Subtest: a wrong password or a malformed hash does not verify
# tests 75
# suites 0
# pass 75
# fail 0
# cancelled 0
# skipped 0
# todo 0
# duration_ms 553.480676
# start of coverage report
# -------------------------------------------------------------------------
# file                     | line % | branch % | funcs % | uncovered lines
# -------------------------------------------------------------------------
# src                      |        |          |         | 
#  errors.js               | 100.00 |   100.00 |  100.00 | 
#  security                |        |          |         | 
#   passwordHasher.js      | 100.00 |   100.00 |  100.00 | 
#  services                |        |          |         | 
#   authService.js         |  96.00 |    86.96 |  100.00 | 30-31
#   bookingService.js      | 100.00 |    96.43 |   87.50 | 
#   eventService.js        | 100.00 |   100.00 |   93.33 | 
#  util                    |        |          |         | 
#   money.js               | 100.00 |   100.00 |   50.00 | 
#   validation.js          |  73.68 |   100.00 |   50.00 | 15-19
# tests                    |        |          |         | 
#  helpers                 |        |          |         | 
#   fakes.js               | 100.00 |    98.78 |  100.00 | 
#  unit                    |        |          |         | 
#   authService.test.js    | 100.00 |   100.00 |  100.00 | 
#   bookingService.test.js | 100.00 |   100.00 |  100.00 | 
#   eventService.test.js   | 100.00 |   100.00 |  100.00 | 
#   passwordHasher.test.js | 100.00 |   100.00 |  100.00 | 
# -------------------------------------------------------------------------
# all files                |  99.09 |    98.26 |   97.32 | 
# -------------------------------------------------------------------------
# end of coverage report
```
## Frontend tests
```
# Subtest: an upcoming event with seats can be booked
# Subtest: a sold out event cannot be booked
# Subtest: a started event cannot be booked
# Subtest: ticket count must be a whole number within the seats left
# Subtest: empty search filters are left out of the query
# tests 5
# suites 0
# pass 5
# fail 0
# cancelled 0
# skipped 0
# todo 0
# duration_ms 62.633455
```
## Integration tests: not run
