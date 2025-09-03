// Philippine Address Data for Dropdowns

export interface PhilippineLocation {
  regions: Region[];
}

export interface Region {
  code: string;
  name: string;
  provinces: Province[];
}

export interface Province {
  code: string;
  name: string;
  municipalities: Municipality[];
}

export interface Municipality {
  code: string;
  name: string;
  barangays: string[];
}

// Sample data for major regions and cities (can be expanded)
export const philippineLocations: PhilippineLocation = {
  regions: [
    {
      code: "NCR",
      name: "National Capital Region (NCR)",
      provinces: [
        {
          code: "00",
          name: "Metro Manila",
          municipalities: [
            {
              code: "1374",
              name: "Quezon City",
              barangays: [
                "Barangay 1", "Barangay 2", "Barangay 3", "Barangay 4", "Barangay 5",
                "Bagong Pag-asa", "Batasan Hills", "Commonwealth", "Cubao", "Diliman",
                "Fairview", "Kamuning", "La Loma", "Libis", "Loyola Heights",
                "Malaya", "Marikina Heights", "New Manila", "Novaliches", "Project 4",
                "San Francisco del Monte", "Santo Domingo", "Sikatuna Village", "Teachers Village", "Timog"
              ]
            },
            {
              code: "1376",
              name: "Manila",
              barangays: [
                "Barangay 1", "Barangay 2", "Barangay 3", "Barangay 4", "Barangay 5",
                "Binondo", "Ermita", "Intramuros", "Malate", "Paco", "Pandacan", "Port Area",
                "Quiapo", "Sampaloc", "San Andres", "San Miguel", "San Nicolas", "Santa Ana",
                "Santa Cruz", "Santa Mesa", "Tondo"
              ]
            },
            {
              code: "1371",
              name: "Caloocan",
              barangays: [
                "Barangay 1", "Barangay 2", "Barangay 3", "Barangay 4", "Barangay 5",
                "Bagong Barrio", "Bagong Silang", "Camarin", "Grace Park", "Kaybiga",
                "La Loma", "Libis", "Maysilo", "Monumento", "North Bay Boulevard South",
                "Novaliches Proper", "Sangandaan", "Tala", "Tandang Sora", "University Hills"
              ]
            },
            {
              code: "1373",
              name: "Makati",
              barangays: [
                "Barangay 1", "Barangay 2", "Barangay 3", "Barangay 4", "Barangay 5",
                "Bel-Air", "Cembo", "Comembo", "Dasmariñas", "East Rembo", "Forbes Park",
                "Guadalupe Nuevo", "Guadalupe Viejo", "Kasilawan", "La Paz", "Magallanes",
                "Olympia", "Palanan", "Pembo", "Pinagkaisahan", "Pio del Pilar",
                "Pitogo", "Poblacion", "Post Proper Northside", "Post Proper Southside",
                "Rizal", "Salcedo", "San Antonio", "San Isidro", "San Lorenzo", "Santa Cruz",
                "Singkamas", "South Cembo", "Tejeros", "Urdaneta", "Valenzuela", "West Rembo"
              ]
            },
            {
              code: "1372",
              name: "Las Piñas",
              barangays: [
                "Almanza Dos", "Almanza Uno", "B.F. International Village", "Daniel Fajardo",
                "Elias Aldana", "Ilaya", "Manuyo Dos", "Manuyo Uno", "Pamplona Dos",
                "Pamplona Tres", "Pamplona Uno", "Pilar", "Poblacion", "Pulang Lupa Dos",
                "Pulang Lupa Uno", "Talon Dos", "Talon Kuatro", "Talon Singko", "Talon Tres", "Talon Uno"
              ]
            },
            {
              code: "1375",
              name: "Pasig",
              barangays: [
                "Bagong Ilog", "Bagong Katipunan", "Bambang", "Buting", "Caniogan", "Dela Paz",
                "Kalawaan", "Kapasigan", "Kapitolyo", "Malinao", "Manggahan", "Maybunga",
                "Oranbo", "Palatiw", "Pinagbuhatan", "Pineda", "Rosario", "Sagad",
                "San Antonio", "San Joaquin", "San Jose", "San Miguel", "San Nicolas",
                "Santa Lucia", "Santa Rosa", "Santo Tomas", "Santolan", "Sumilang",
                "Ugong", "Wawa"
              ]
            }
          ]
        }
      ]
    },
    {
      code: "CAR",
      name: "Cordillera Administrative Region (CAR)",
      provinces: [
        {
          code: "14",
          name: "Benguet",
          municipalities: [
            {
              code: "1401",
              name: "Baguio City",
              barangays: [
                "A. Bonifacio-Caguioa-Rimando (Rizal Monument)", "Abanao-Zandueta-Kayong-Chugum-Otek (AZKCO)",
                "Alfonso Tabora", "Ambiong", "Andres Bonifacio (Lower Bokawkan)", "Apugan-Loakan",
                "Aurora Hill, North Central", "Aurora Hill, South Central", "Bakakeng Central",
                "Bakakeng Norte", "Balsigan", "Bayan Park East", "Bayan Park Village",
                "Bayan Park West", "BGH Compound", "Brookside", "Brookspoint", "Cabinet Hill-Teachers Camp",
                "Camdas", "Camp 7", "Camp 8", "Camp Allen", "Campo Filipino", "Country Club Village",
                "Cresencia Village", "Dagsaan", "Dizon Subdivision", "Dominican Hill-Mirador",
                "DPS Area", "East Modern Site", "Engineers' Hill", "Fairview Village",
                "Ferdinand", "Fort del Pilar", "General Emilio F. Aguinaldo (Quirino-Magsaysay, Lower)",
                "General Luna, Lower", "General Luna, Upper", "Gibraltar", "Greenwater Village",
                "Guisad Central", "Guisad Surong", "Happy Hollow", "Harrison-Claudio Carantes",
                "Hillside", "Holy Ghost Extension", "Holy Ghost Proper", "Honeymoon (Honeymoon-Holy Ghost)",
                "Imelda R. Marcos (La Salle)", "Imelda Village", "Irisan", "Kagitingan", "Kayang Extension",
                "Kayang-Hilltop", "Kias", "Legarda-Burnham-Kisad", "Loakan Proper", "Lourdes Subdivision Extension",
                "Lourdes Subdivision Lower", "Lourdes Subdivision Proper", "Lualhati", "Lucnab",
                "Magsaysay Private Road", "Magsaysay, Lower", "Magsaysay, Upper", "Malcolm Square-Perfecto (Rizal Monument)",
                "Manuel A. Roxas", "Market Subdivision, Upper", "Middle Quezon Hill Subdivision",
                "Military Cut-off", "Mines View Park", "Modern Site, Central", "Modern Site, East",
                "Modern Site, West", "MRR-Queen of Peace", "New Lucban", "Outlook Drive", "Pacdal",
                "Padre Burgos", "Padre Zamora", "Palma-Urbano (Cariño-Palma)", "Phil-Am", "Pinget",
                "Pinsao Pilot Project", "Pinsao Proper", "Poliwes", "Pucsusan", "Quezon Hill Proper",
                "Quezon Hill, East", "Quezon Hill, Middle", "Quezon Hill, West", "Quirino Hill, East",
                "Quirino Hill, Lower", "Quirino Hill, Middle", "Quirino Hill, West", "Quirino-Magsaysay, Upper (Loakan-Atok Road)",
                "Rock Quarry, Lower", "Rock Quarry, Middle", "Rock Quarry, Upper", "Salud Mitra",
                "Sanitary Camp, North", "Sanitary Camp, South", "Santa Scholastica", "Santo Rosario",
                "Santo Tomas Proper", "Santo Tomas School Area", "SLU-SVP Housing Village",
                "South Drive", "Teodoro Peña", "Trancoville", "Upper Bokawkan", "Upper General Luna",
                "Upper Magsaysay", "Victoria Village", "West Modern Site"
              ]
            }
          ]
        }
      ]
    },
    {
      code: "01",
      name: "Ilocos Region (Region I)",
      provinces: [
        {
          code: "0128",
          name: "Ilocos Norte",
          municipalities: [
            {
              code: "012801",
              name: "Laoag City",
              barangays: [
                "Barangay No. 1, San Lorenzo", "Barangay No. 2, Santa Joaquina", "Barangay No. 3, Nalbo",
                "Barangay No. 4, Balacad", "Barangay No. 5, Salet", "Barangay No. 6, San Matias",
                "Barangay No. 7-A, Barit-Barito", "Barangay No. 8, San Guillermo", "Barangay No. 9, Nangalisan (Pob.)",
                "Barangay No. 10, San Isidro", "Barangay No. 11, Suba", "Barangay No. 12, Cataban",
                "Araniw", "Balatong", "Balatok", "Bimmanga", "Buttong", "Caaoacan", "Cabungaan",
                "Calayab", "Camangaan", "Cavit", "Darayday", "Dibua Norte", "Dibua Sur", "Gaang",
                "Lagui-Sail", "Lataag", "Mangato", "Palpalokada", "Pila", "San Mateo", "Tangid",
                "Vira", "Zamboanguita"
              ]
            }
          ]
        }
      ]
    },
    {
      code: "02",
      name: "Cagayan Valley (Region II)",
      provinces: [
        {
          code: "0231",
          name: "Cagayan",
          municipalities: [
            {
              code: "023129",
              name: "Tuguegarao City",
              barangays: [
                "Annafunan East", "Annafunan West", "Atulayan Norte", "Atulayan Sur", "Bagay",
                "Buntun", "Capatan", "Carig", "Caritan Centro", "Caritan Norte", "Caritan Sur",
                "Centro 1 (Poblacion)", "Centro 2 (Poblacion)", "Centro 3 (Poblacion)", "Centro 4 (Poblacion)",
                "Centro 5 (Poblacion)", "Centro 6 (Poblacion)", "Centro 7 (Poblacion)", "Centro 8 (Poblacion)",
                "Centro 9 (Poblacion)", "Centro 10 (Poblacion)", "Centro 11 (Poblacion)", "Centro 12 (Poblacion)",
                "Cunneng", "Dadda", "Gosi Norte", "Gosi Sur", "Larion Alto", "Larion Bajo",
                "Leonarda", "Libag Norte", "Libag Sur", "Linao East", "Linao Norte", "Linao West",
                "Namabbalan Norte", "Namabbalan Sur", "Pallua Norte", "Pallua Sur", "Pengue-Ruyu",
                "Reyes", "San Gabriel", "Tagga", "Tanza", "Ugac Norte", "Ugac Sur"
              ]
            }
          ]
        }
      ]
    },
    {
      code: "03",
      name: "Central Luzon (Region III)",
      provinces: [
        {
          code: "0354",
          name: "Pampanga",
          municipalities: [
            {
              code: "035410",
              name: "Angeles City",
              barangays: [
                "Agapito del Rosario", "Amsic", "Balibago", "Capaya", "Claro M. Recto", "Cuayan",
                "Cutcut", "Cutud", "Lourdes Northwest", "Lourdes Sur", "Lourdes Sur East",
                "Malabanas", "Malabanias", "Margot", "Ninoy Aquino", "Pampang", "Pulung Bulu",
                "Pulung Cacutud", "Pulung Maragul", "Salapungan", "San Jose", "San Nicolas",
                "Santa Teresita", "Santa Trinidad", "Santo Cristo", "Santo Domingo", "Sapalibutad",
                "Sapangbato", "Tabun", "Timog", "Urdaneta", "Villa Sol"
              ]
            },
            {
              code: "035419",
              name: "San Fernando City",
              barangays: [
                "Alasas", "Baliti", "Bulaon", "Calulut", "Del Carmen", "Del Pilar", "Del Rosario",
                "Dolores", "Juliana", "Lara", "Lourdes", "Magliman", "Malino", "Panipuan",
                "Quebiawan", "Saguin", "San Agustin", "San Felipe", "San Isidro", "San Jose",
                "San Juan", "San Nicolas", "San Pedro", "Santa Lucia", "Santa Teresita", "Santo Niño",
                "Santo Rosario", "Sindalan", "Telabastagan"
              ]
            },
            {
              code: "035401",
              name: "Apalit",
              barangays: [
                "Balucuc", "Calantipe", "Cansinala", "Capalangan", "Colgante", "Paligui",
                "Panicuason", "San Juan", "San Vicente", "Sucad", "Sulipan", "Tabuyuc"
              ]
            },
            {
              code: "035402",
              name: "Arayat",
              barangays: [
                "Bano", "Buensuceso", "Candating", "Gatiawin", "La Paz", "Lacmit", "Mangga",
                "Paralaya", "Plazang Luma", "San Agustin Norte", "San Agustin Sur", "San Antonio",
                "San Jose Mesulo", "San Juan Bano", "San Mateo", "San Nicolas", "San Roque Bitas",
                "Santa Ana", "Santo Niño", "Suclayin", "Telapayong"
              ]
            },
            {
              code: "035403",
              name: "Bacolor",
              barangays: [
                "Cabambangan", "Cabetican", "Cabalantian", "Calibutbut", "Concepcion", "Duat",
                "Maimpis", "San Vicente", "Saguin", "Santa Barbara", "Santa Ines", "Dolores"
              ]
            },
            {
              code: "035407",
              name: "Guagua",
              barangays: [
                "Ascomo", "Bancal", "Betis", "Dezas", "Estacion", "Lambac", "Nambalan",
                "Plaza Burgos", "San Agustin", "San Jose", "San Nicolas", "San Roque",
                "Santa Filomena", "Santo Cristo", "Sto. Rosario"
              ]
            },
            {
              code: "035414",
              name: "Mabalacat City",
              barangays: [
                "Atlu Bola", "Bical", "Bundagul", "Cacutud", "Camachiles", "Dapdap",
                "Dau", "Dolores", "Duquit", "Escaler", "Lakandula", "Mabiga", "Macabacle",
                "Magalang", "Poblacion", "Poblacion I", "Poblacion II", "San Francisco",
                "San Joaquin", "Santo Rosario", "Sapang Biabas", "Sapang Uwak", "Tabun"
              ]
            },
            {
              code: "035413",
              name: "Lubao",
              barangays: [
                "Bancal Pugad", "Bancal Sinubli", "Baruya", "Lourdes", "Prado Siongco",
                "Saguin", "San Antonio", "San Matias", "San Nicolas 1st", "San Nicolas 2nd",
                "Santa Catalina", "Santa Cruz", "Santo Tomas"
              ]
            }
          ]
        },
        {
          code: "0349",
          name: "Bataan",
          municipalities: [
            {
              code: "034901",
              name: "Abucay",
              barangays: [
                "Bangkal", "Calaylayan", "Capitangan", "Gabon", "Laon", "Mabatang", "Omboy",
                "Salian", "Wawa"
              ]
            },
            {
              code: "034902",
              name: "Bagac",
              barangays: [
                "Bagumbayan", "Binuangan", "Ibaba", "Pag-asa", "Parang", "Quinawan", "Saysain",
                "Bagac", "Binukawan", "Paysawan"
              ]
            },
            {
              code: "034903",
              name: "Balanga City",
              barangays: [
                "Bagong Silang", "Bagumbayan", "Cabog-Cabog", "Central", "Cupang North",
                "Cupang Proper", "Cupang West", "Dangcol", "Doña Francisca", "Ibayo",
                "Lote", "Malabia", "Munting Batangas", "Poblacion", "Port Area", "Pto. Rivas Ibaba",
                "Pto. Rivas Itaas", "San Jose", "Sibacan", "Talisay", "Tanato", "Tenejero",
                "Tortugas", "Tuyo"
              ]
            },
            {
              code: "034911",
              name: "Mariveles",
              barangays: [
                "Alas-asin", "Alasasin", "Alon-Alon", "Balon-Anito", "Barangay 1", "Barangay 2",
                "Barangay 3", "Barangay 4", "Barangay 5", "Batangas II", "Biaan", "Cabcaben",
                "Camaya", "Lucanin", "Malaya", "Mt. View", "Poblacion", "San Carlos", "San Isidro",
                "Sisiman", "Townsite"
              ]
            }
          ]
        },
        {
          code: "0355",
          name: "Bulacan",
          municipalities: [
            {
              code: "035501",
              name: "Angat",
              barangays: [
                "Banaban", "Binagbag", "Donacion", "Encanto", "Laog", "Niugan", "Poblacion",
                "San Pedro", "Sulit", "Wawa"
              ]
            },
            {
              code: "035518",
              name: "Malolos City",
              barangays: [
                "Anilao", "Atlag", "Babatnin", "Bagna", "Bagong Nayon", "Bangkal", "Barihan",
                "Bulihan", "Caingin", "Calero", "Caliligawan", "Canalate", "Caniogan",
                "Catmon", "Cofradia", "Dakila", "Guinhawa", "Ligas", "Liyang", "Longos",
                "Look 1st", "Look 2nd", "Lugam", "Mambog", "Masile", "Matimbo", "Mojon",
                "Namayan", "Niugan", "Pamarawan", "Panasahan", "Pinaod", "San Agustin",
                "San Gabriel", "San Juan", "San Vicente", "Santiago", "Santol", "Su-ngay",
                "Sumapang Bata", "Sumapang Matanda", "Taal", "Tikay"
              ]
            },
            {
              code: "035515",
              name: "Meycauayan City",
              barangays: [
                "Bagbaguin", "Bahay Pare", "Bancal", "Banga", "Bayugo", "Calvario", "Camalig",
                "Hulo", "Iba", "Langka", "Lias", "Libtong", "Liputan", "Malhacan", "Pajo",
                "Pantoc", "Poblacion", "Saluysoy", "St. Francis", "Tugatog", "Ubihan", "Zamora"
              ]
            },
            {
              code: "035519",
              name: "San Jose del Monte City",
              barangays: [
                "Assumption", "Bagong Buhay I", "Bagong Buhay II", "Bagong Buhay III", "Ciudad Real",
                "Dulong Bayan", "Fatima I", "Fatima II", "Fatima III", "Fatima IV", "Fatima V",
                "Francisco Homes-Guijo", "Francisco Homes-Mulawin", "Francisco Homes-Narra",
                "Francisco Homes-Yakal", "Gaya-gaya", "Graceville", "Kaypian", "Kaybanban",
                "Lawang Pare", "Maharlika", "Minuyan Proper", "Minuyan I", "Minuyan II",
                "Minuyan III", "Minuyan IV", "Minuyan V", "Paradise III", "Poblacion",
                "Poblacion I", "San Isidro", "San Manuel", "San Martin de Porres", "San Pedro",
                "San Rafael I", "San Rafael II", "San Rafael III", "San Rafael IV", "San Rafael V",
                "Santa Cruz", "Santo Cristo", "Santo Niño I", "Santo Niño II", "Sapang Palay",
                "St. Martin de Porres", "Tungkong Mangga"
              ]
            }
          ]
        },
        {
          code: "0356",
          name: "Nueva Ecija",
          municipalities: [
            {
              code: "035601",
              name: "Aliaga",
              barangays: [
                "Bibiclat", "Bucot", "Pinamalisan", "Poblacion East", "Poblacion West", "San Carlos",
                "San Emilio", "San Felipe", "San Gregorio Norte", "San Gregorio Sur", "San Juan",
                "Santo Tomas"
              ]
            },
            {
              code: "035604",
              name: "Cabanatuan City",
              barangays: [
                "Aduas Norte", "Aduas Sur", "Bagong Sikat", "Bakero", "Barrera", "Bitas",
                "Camp Tinio", "Caudillo", "Centro East", "Centro West", "Daang Sarile",
                "Dicarma", "Dolores", "H. Concepcion", "Lagare", "Mahipon", "Magsaysay Norte",
                "Magsaysay Sur", "Maizemnet", "Malapit", "Malayantoc", "Mambog Norte",
                "Mambog Sur", "Palusapis", "Poblacion", "Pury", "Rosales", "Sabani",
                "San Antonio", "San Josef Sur", "San Roque", "Sangitan East", "Sangitan West",
                "Santa Arcadia", "Santa Rita", "Sarmiento", "Sumacab Este", "Sumacab Norte",
                "Sumacab Sur", "Talipapa", "Terminal", "Valle Cruz", "Ward I", "Ward II",
                "Ward III", "Zulueta"
              ]
            },
            {
              code: "035621",
              name: "Palayan City",
              barangays: [
                "Atate", "Cabuaan", "Doña Josefa", "Gonzales East", "Gonzales West", "Imelda Valley",
                "Kaliwanagan", "Kibungan", "Langca", "Malate", "Maligaya", "Marcos",
                "Minuyan Norte", "Minuyan Sur", "Naugarayan", "Palayan City Proper",
                "Singalat", "Villa Floresta", "Villa Marina"
              ]
            },
            {
              code: "035608",
              name: "Gapan City",
              barangays: [
                "Bayanihan", "Bungo", "Calabalabaan", "Kapaang", "Liwanag", "Mangino",
                "Pambuan", "Pangkaliwaan", "San Lorenzo", "San Nicolas", "San Vicente",
                "Santa Cruz", "Santo Cristo Norte", "Santo Cristo Sur", "Santo Niño Norte",
                "Santo Niño Sur", "Tabang", "Tabog"
              ]
            },
            {
              code: "035625",
              name: "San Antonio",
              barangays: [
                "Buliran", "Cama Juan", "Lawang Kupang", "Luyos", "Papaya", "Poblacion East",
                "Poblacion West", "San Bartolome", "San Mariano", "San Nicolas", "San Roque",
                "Santa Barbara", "Santo Cristo", "Taguig", "Tarukan"
              ]
            }
          ]
        },
        {
          code: "0357",
          name: "Tarlac",
          municipalities: [
            {
              code: "035701",
              name: "Anao",
              barangays: [
                "Poblacion East", "Poblacion West", "San Antonio", "San Joaquin", "San Nicolas",
                "San Vicente", "Santa Lucia", "Santo Domingo"
              ]
            },
            {
              code: "035717",
              name: "Tarlac City",
              barangays: [
                "Aguso", "Alvindia Segundo", "Amucao", "Armenia", "Asturias", "Atioc", "Balete",
                "Balite", "Balingcanaway", "Banaba", "Baras", "Batang-batang", "Binauganan",
                "Bora", "Bularit", "Buhay na Tubig", "Calingcuan", "Cut-cut I", "Cut-cut II",
                "Dalayap", "Dela Paz", "Dolores", "Laoang", "Ligtasan", "Lourdes", "Maliwalo",
                "Mapalacsiao", "Matatalaib", "Paraiso", "Poblacion", "Salapungan", "San Carlos",
                "San Francisco", "San Isidro", "San Jose", "San Jose de Urquico", "San Juan de Mata",
                "San Luis", "San Manuel", "San Miguel", "San Nicolas", "San Pascual",
                "San Rafael", "San Roque", "San Sebastian", "San Vicente", "Santa Cruz",
                "Santa Maria", "Santo Cristo", "Santo Domingo", "Santo Niño", "Sapang Maragul",
                "Sepung Calzada", "Sinait", "Suizo", "Tariji", "Tibag", "Ungot", "Villa Bacolor"
              ]
            },
            {
              code: "035704",
              name: "Bamban",
              barangays: [
                "Anupul", "Bangcud", "Culubasa", "Dapdap", "Lourdes", "Magsaysay", "Poblacion",
                "San Roque", "Santo Niño", "Sto. Rosario", "Talaga"
              ]
            },
            {
              code: "035705",
              name: "Capas",
              barangays: [
                "Aranguren", "Armenia", "Bueno", "Cristo Rey", "Cutcut", "Dolores", "Lawy",
                "Manlapig", "Maruglu", "O'Donnell", "Patling", "Pio Quinto", "Poblacion",
                "Santa Juliana", "Santa Lucia", "Santa Rita", "Santo Domingo I", "Santo Domingo II",
                "Santo Rosario", "Talaga"
              ]
            }
          ]
        },
        {
          code: "0369",
          name: "Zambales",
          municipalities: [
            {
              code: "036901",
              name: "Botolan",
              barangays: [
                "Bangan", "Batonlapoc", "Burgos", "Carael", "Dalisay", "Danacbunga", "Loob-Bunga",
                "Mambog", "Moraza", "Oyang", "Parel", "Poblacion", "Porac", "San Isidro",
                "Villar"
              ]
            },
            {
              code: "036905",
              name: "Olongapo City",
              barangays: [
                "Asinan", "Banicain", "Barretto", "East Bajac-bajac", "East Tapinac", "Gordon Heights",
                "Kalaklan", "Mabayuan", "New Cabalan", "New Ilalim", "New Kababae", "New Kalsada",
                "Old Cabalan", "Pag-asa", "Santa Rita", "West Bajac-bajac", "West Tapinac"
              ]
            },
            {
              code: "036915",
              name: "Subic",
              barangays: [
                "Aningway", "Baraca-camachile", "Batiawan", "Calapandayan", "Cawag",
                "Gunner's Loop", "Matain", "Naugsol", "Pamatawan", "San Isidro", "Wawandue"
              ]
            }
          ]
        },
        {
          code: "0371",
          name: "Aurora",
          municipalities: [
            {
              code: "037101",
              name: "Baler",
              barangays: [
                "Barangay I (Poblacion)", "Barangay II (Poblacion)", "Barangay III (Poblacion)",
                "Barangay IV (Poblacion)", "Buhangin", "Calabuanan", "Obligacion", "Pingit",
                "Reserva", "Sabang", "Suklayin", "Zabali"
              ]
            },
            {
              code: "037103",
              name: "Casiguran",
              barangays: [
                "Barangay 1 (Poblacion)", "Barangay 2 (Poblacion)", "Barangay 3 (Poblacion)",
                "Barangay 4 (Poblacion)", "Bianoan", "Cozo", "Culat", "Dibacong", "Ditinagyan",
                "Esperanza", "Lual", "Marikit", "Tabas", "Tinib"
              ]
            }
          ]
        }
      ]
    },
    {
      code: "04A",
      name: "CALABARZON (Region IV-A)",
      provinces: [
        {
          code: "0458",
          name: "Rizal",
          municipalities: [
            {
              code: "045801",
              name: "Antipolo",
              barangays: [
                "Bagong Nayon", "Beverly Hills", "Calawis", "Dalig", "De la Paz", "Dela Paz",
                "Don Carlos", "Eucalyptus Hills", "Genesis", "Inarawan", "Kokomo", "Lores",
                "Mambugan", "Mayamot", "Muntindilao", "San Isidro", "San Jose", "San Luis",
                "San Roque", "Santa Cruz", "Santo Niño", "Dela Paz", "Villa Gracia"
              ]
            }
          ]
        },
        {
          code: "0456",
          name: "Laguna",
          municipalities: [
            {
              code: "045626",
              name: "Santa Rosa",
              barangays: [
                "Aplaya", "Balibago", "Caingin", "Dila", "Dita", "Don Jose", "Ibaba",
                "Kanluran", "Labas", "Macabling", "Malusak", "Market Area", "Pooc",
                "Pulong Santa Cruz", "Santo Domingo", "Sinalhan", "Tagapo", "Balibago"
              ]
            }
          ]
        }
      ]
    },
    {
      code: "07",
      name: "Central Visayas (Region VII)",
      provinces: [
        {
          code: "0722",
          name: "Cebu",
          municipalities: [
            {
              code: "072217",
              name: "Cebu City",
              barangays: [
                "Adlaon", "Agsungot", "Apas", "Bacayan", "Banilad", "Binaliw", "Bonbon",
                "Budla-an", "Buhisan", "Bulacao", "Busay", "Calamba", "Cambinocot", "Capitol Site",
                "Carreta", "Central Poblacion", "Cogon Pardo", "Cogon Ramos", "Day-as", "Duljo Fatima",
                "Ermita", "Guadalupe", "Guba", "Hippodromo", "Inayawan", "Kalubihan", "Kalunasan",
                "Kamagayan", "Kasambagan", "Kinasang-an Pardo", "Labangon", "Lahug", "Lorega San Miguel",
                "Lusaran", "Luz", "Mabini", "Mabolo", "Malubog", "Mambaling", "Pahina Central",
                "Pahina San Nicolas", "Pardo", "Parian", "Pasil", "Pit-os", "Poblacion Pardo",
                "Pulangbato", "Pung-ol Sibugay", "Punta Princesa", "Quiot", "Sambag I", "Sambag II",
                "San Antonio", "San Jose", "San Nicolas Proper", "San Roque", "Santa Cruz",
                "Santo Niño", "Sapangdaku", "Sawang Calero", "Sinsin", "Sirao", "Suba",
                "Sudlon I", "Sudlon II", "Tabunan", "Tagbao", "Talamban", "Tejero", "Tinago",
                "Tisa", "To-ong", "Zapatera"
              ]
            }
          ]
        }
      ]
    },
    {
      code: "11",
      name: "Davao Region (Region XI)",
      provinces: [
        {
          code: "1123",
          name: "Davao del Sur",
          municipalities: [
            {
              code: "112314",
              name: "Davao City",
              barangays: [
                "1-A (Poblacion)", "2-A (Poblacion)", "3-A (Poblacion)", "4-A (Poblacion)", "5-A (Poblacion)",
                "6-A (Poblacion)", "7-A (Poblacion)", "8-A (Poblacion)", "9-A (Poblacion)", "10-A (Poblacion)",
                "Agdao", "Alambre", "Angalan", "Bago Aplaya", "Bago Gallera", "Baguio", "Baliok",
                "Bankerohan", "Baracatan", "Barangay 19-B", "Barangay 20-B", "Barangay 21-C",
                "Barangay 22-C", "Barangay 23-C", "Barangay 24-C", "Barangay 25-C", "Barangay 26-C",
                "Barangay 27-C", "Barangay 28-C", "Barangay 29-C", "Barangay 30-C", "Barangay 31-D",
                "Barangay 32-D", "Barangay 33-D", "Barangay 34-D", "Barangay 35-D", "Barangay 36-D",
                "Barangay 37-D", "Barangay 38-D", "Barangay 39-D", "Barangay 40-D", "Binugao",
                "Bucana", "Buda", "Buhangin", "Bunawan", "Buot-Taup", "Cabantian", "Cadalian",
                "Calinan", "Callawa", "Catalunan Grande", "Catalunan Pequeño", "Catitipan", "Cawayan",
                "Centro (San Juan)", "Colosas", "Communal", "Crossing Bayabas", "Dacudao", "Daliao",
                "Daliaon Plantation", "Datu Salumay", "Eden", "Fatima", "Gatungan", "Gumalang",
                "Ilang", "Indangan", "Lacson", "Lamanan", "Leon Garcia", "Lizada", "Ma-a",
                "Magtuod", "Mahayag", "Malabog", "Malagamot", "Malamba", "Manambulan", "Mandug",
                "Manuel Guianga", "Mapula", "Marapangi", "Matina Aplaya", "Matina Crossing",
                "Matina Pangi", "Megkawayan", "Mintal", "Mulig", "New Carmen", "New Valencia",
                "Pampanga", "Panacan", "Panalum", "Pandaitan", "Pangyan", "Paquibato", "Rafael Castillo",
                "Riverside", "Saloy", "Sasa", "Sirib", "Sirawan", "Sumimao", "Tacunan", "Tagakpan",
                "Tagluno", "Tagurano", "Talomo", "Talomo Proper", "Tamayong", "Tamugan", "Tibuloy",
                "Tibungco", "Tigatto", "Toril", "Tugbok", "Ula", "Vicente Hizon Sr.", "Waan",
                "Wangan", "Wilfredo Aquino"
              ]
            }
          ]
        }
      ]
    }
  ]
};

// Helper functions
export const getRegions = () => philippineLocations.regions;

export const getProvincesByRegion = (regionCode: string) => {
  const region = philippineLocations.regions.find(r => r.code === regionCode);
  return region ? region.provinces : [];
};

export const getMunicipalitiesByProvince = (regionCode: string, provinceCode: string) => {
  const region = philippineLocations.regions.find(r => r.code === regionCode);
  if (!region) return [];
  
  const province = region.provinces.find(p => p.code === provinceCode);
  return province ? province.municipalities : [];
};

export const getBarangaysByMunicipality = (regionCode: string, provinceCode: string, municipalityCode: string) => {
  const region = philippineLocations.regions.find(r => r.code === regionCode);
  if (!region) return [];
  
  const province = region.provinces.find(p => p.code === provinceCode);
  if (!province) return [];
  
  const municipality = province.municipalities.find(m => m.code === municipalityCode);
  return municipality ? municipality.barangays : [];
};