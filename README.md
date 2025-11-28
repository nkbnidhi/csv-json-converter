# CSV to JSON Converter with Nested Field Support  
### (Node.js, Express, PostgreSQL, Streaming Parser)

This project converts a CSV file into JSON objects, handles nested properties using dot-notation, stores rows into PostgreSQL in batches, and prints an age-group distribution as required.  
No external CSV-to-JSON libraries were used.

---

##  Features

✔ Custom CSV streaming parser (no 3rd-party CSV libraries)  
✔ Handles quotes, escaped quotes, commas, and newlines inside fields  
✔ Converts dotted headers (e.g., `address.city`) into nested JSON  
✔ Validates mandatory fields (firstName, lastName, age)  
✔ Builds:
- `"name"` string (first + last)
- `"address"` JSON
- `"additional_info"` JSON  
✔ Batch insertion into PostgreSQL  
✔ Prints age distribution in EXACT assignment format  
✔ Fully streaming – works for very large CSV files (>50,000 rows)

---

##  Project Structure
csv-json-converter/
│
├── app.js
├── csvParser.js
├── helpers.js
├── input.csv
├── .env
├── README.md
├── package.json
└── node_modules/

## Requirements

-Node.js v16+
-PostgreSQL
-npm
-curl or Postman

## Installation & Setup
1. Install Node modules
npm install

2. Create .env
DATABASE_URL=postgres://postgres:<yourpassword>@localhost:5432/csv_import_db
CSV_INPUT_PATH=./input.csv
PORT=3000
BATCH_SIZE=1000

3.PostgreSQL Setup
psql -U postgres
Create DataBase:
CREATE DATABASE csv_import_db;
Enter DB:
\c csv_import_db;
Create table:
CREATE TABLE public.users (
  id serial PRIMARY KEY,
  "name" varchar NOT NULL,
  age int NOT NULL,
  address jsonb NULL,
  additional_info jsonb NULL
);
Sample CSV (input.csv)
name.firstName,name.lastName,age,address.line1,address.city,gender,notes
Nidhi,Brahmgotia,23,"Narmada Pradise, Block A","Mumbai",Female,"Loves coding"
Pradeep,Choudhary,22,"Shanti Nagar, Block B","Bengaluru",Male,"Enjoy coding"
Ravi,Kumar,17,"Line A, Building 5","Mumbai",Male,"Enjoys painting"
Asha,Sharma,45,NoAddress,Delhi,Female,"Works in NASA"

## Running the Server
node app.js
output :
Server running on port 3000

## Trigger Import
curl.exe -X POST http://localhost:3000/import

Postman:
Method: POST


## Expected Response
{
  "inserted": 4,
  "distribution": {
    "< 20": 25,
    "20 to 40": 50,
    "40 to 60": 25,
    "> 60": 0
  }
}

Console Output:
Starting CSV import...
Inserted batch of 4 rows
Age-Group   % Distribution
< 20        25
20 to 40    50
40 to 60    25
> 60        0

## Verify Data in PostgreSQL
psql -U postgres -d csv_import_db
SELECT * FROM public.users;


## Conclusion

This project satisfies all assignment requirements:

✔ Custom CSV parser
✔ No external CSV library
✔ Nested JSON
✔ Batch insert
✔ JSONB storage
✔ Age distribution output
