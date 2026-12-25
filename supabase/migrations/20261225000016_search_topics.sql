-- Pages and categories for what people search most about Katy. Text that an administrator changed is kept.
create temp table q as select $q${
 "cats": [
  {
   "section": "directory",
   "slug": "garage-doors",
   "name": "Garage Door Repair",
   "icon": "Warehouse",
   "sort": 42,
   "summary": "Garage door repair and installation companies in Katy, with addresses and phone numbers.",
   "faqs": [
    {
     "q": "What should I ask a garage door company before it comes?",
     "a": "Ask for the full price of the visit, what the repair may add, and the name on the invoice. Get it in writing before work starts. A broken spring is under strong tension, so leave it to a technician."
    }
   ]
  },
  {
   "section": "directory",
   "slug": "locksmiths",
   "name": "Locksmiths",
   "icon": "KeyRound",
   "sort": 44,
   "summary": "Locksmiths in Katy. In Texas, a locksmith company must be licensed by the Department of Public Safety.",
   "faqs": [
    {
     "q": "How do I check a locksmith in Texas?",
     "a": "Ask for the company license number and look it up with the Texas Department of Public Safety Private Security Program. Agree on the full price before the work starts, because a very low phone quote can grow at the door."
    }
   ]
  },
  {
   "section": "directory",
   "slug": "pest-control",
   "name": "Pest Control",
   "icon": "Shield",
   "sort": 46,
   "summary": "Pest control companies in Katy for ants, termites, roaches, rodents and mosquitoes.",
   "faqs": [
    {
     "q": "Do pest control companies need a license in Texas?",
     "a": "Yes. The Texas Department of Agriculture licenses pest control businesses and the people who apply treatments. Ask for the license number before you sign."
    }
   ]
  },
  {
   "section": "directory",
   "slug": "appliance-repair",
   "name": "Appliance Repair",
   "icon": "Wrench",
   "sort": 48,
   "summary": "Appliance repair companies in Katy for refrigerators, washers, dryers, ovens and dishwashers.",
   "faqs": []
  },
  {
   "section": "directory",
   "slug": "handyman",
   "name": "Handyman, Painting & Repairs",
   "icon": "Hammer",
   "sort": 49,
   "summary": "Painters, fence builders, restoration companies and repair services in Katy.",
   "faqs": []
  },
  {
   "section": "directory",
   "slug": "tree-service",
   "name": "Tree Service",
   "icon": "TreePine",
   "sort": 152,
   "summary": "Tree trimming and removal companies in Katy.",
   "faqs": [
    {
     "q": "When should I trim trees in Katy?",
     "a": "Winter is a common time for most trees, and before hurricane season starts on June 1 is a good time to remove weak limbs over a roof. Ask the company for proof of insurance."
    }
   ]
  },
  {
   "section": "directory",
   "slug": "auto-glass-tint",
   "name": "Auto Glass, Tint & Detailing",
   "icon": "CarFront",
   "sort": 95,
   "summary": "Windshield repair, window tint and car detailing in Katy.",
   "faqs": []
  },
  {
   "section": "directory",
   "slug": "rv-dealers",
   "name": "RV Dealers & Parks",
   "icon": "Truck",
   "sort": 85,
   "summary": "RV dealers and RV parks in Katy. Several are along Interstate 10 west of town.",
   "faqs": []
  },
  {
   "section": "directory",
   "slug": "pediatric-dentists",
   "name": "Pediatric Dentists",
   "icon": "Tooth",
   "sort": 55,
   "summary": "Dentists in Katy who treat children and teenagers.",
   "faqs": [
    {
     "q": "When should a child first see a dentist?",
     "a": "The American Academy of Pediatric Dentistry advises a first visit by the first birthday, or within six months of the first tooth."
    }
   ]
  },
  {
   "section": "directory",
   "slug": "pediatricians",
   "name": "Pediatricians",
   "icon": "Baby",
   "sort": 282,
   "summary": "Doctors’ offices in Katy that care for babies, children and teenagers.",
   "faqs": []
  },
  {
   "section": "directory",
   "slug": "chiropractors",
   "name": "Chiropractors",
   "icon": "HeartPulse",
   "sort": 295,
   "summary": "Chiropractic offices in Katy, with addresses, phone numbers and a map.",
   "faqs": []
  },
  {
   "section": "directory",
   "slug": "physical-therapy",
   "name": "Physical Therapy",
   "icon": "HeartPulse",
   "sort": 296,
   "summary": "Physical therapy and rehabilitation clinics in Katy.",
   "faqs": []
  },
  {
   "section": "directory",
   "slug": "foot-doctors",
   "name": "Foot Doctors",
   "icon": "Stethoscope",
   "sort": 297,
   "summary": "Podiatrists and foot and ankle clinics in Katy.",
   "faqs": []
  },
  {
   "section": "directory",
   "slug": "counseling",
   "name": "Counseling & Mental Health",
   "icon": "Heart",
   "sort": 298,
   "summary": "Counseling, psychiatry and behavior therapy offices in Katy. In a crisis, call or text 988 at any time.",
   "faqs": []
  },
  {
   "section": "directory",
   "slug": "imaging-labs",
   "name": "Labs, MRI & Imaging",
   "icon": "ScanFace",
   "sort": 299,
   "summary": "Medical labs, MRI centers and imaging clinics in Katy.",
   "faqs": []
  },
  {
   "section": "directory",
   "slug": "senior-living",
   "name": "Senior Living & Care",
   "icon": "Users",
   "sort": 322,
   "summary": "Assisted living, memory care, rehabilitation and senior care in Katy.",
   "faqs": [
    {
     "q": "How do I check an assisted living home in Texas?",
     "a": "Texas Health and Human Services licenses assisted living facilities and nursing homes. Its website shows inspection results for each one. Visit more than once, at different times of day."
    }
   ]
  },
  {
   "section": "directory",
   "slug": "martial-arts",
   "name": "Martial Arts",
   "icon": "Trophy",
   "sort": 212,
   "summary": "Karate, taekwondo, jiu-jitsu and kickboxing schools in Katy.",
   "faqs": []
  },
  {
   "section": "directory",
   "slug": "swim-gymnastics",
   "name": "Swim Lessons & Gymnastics",
   "icon": "WavesLadder",
   "sort": 392,
   "summary": "Swim schools and gymnastics gyms in Katy for children and teenagers.",
   "faqs": []
  },
  {
   "section": "directory",
   "slug": "driving-schools",
   "name": "Driving Schools",
   "icon": "Car",
   "sort": 394,
   "summary": "Driving schools in Katy for teenagers and adults.",
   "faqs": [
    {
     "q": "Who licenses driving schools in Texas?",
     "a": "The Texas Department of Licensing and Regulation licenses driver education schools. The Department of Public Safety issues the driver license itself."
    }
   ]
  },
  {
   "section": "directory",
   "slug": "preschools",
   "name": "Preschools & Child Care",
   "icon": "ToyBrick",
   "sort": 388,
   "summary": "Preschools, Montessori schools and child care centers in Katy.",
   "faqs": [
    {
     "q": "How do I check a child care center in Texas?",
     "a": "Texas Health and Human Services has a free search that shows each center’s permit and inspection history. Look up the center before you visit."
    }
   ]
  },
  {
   "section": "directory",
   "slug": "pet-boarding",
   "name": "Pet Boarding & Training",
   "icon": "Dog",
   "sort": 172,
   "summary": "Dog boarding, day care, walking and training in Katy.",
   "faqs": []
  },
  {
   "section": "directory",
   "slug": "staffing-agencies",
   "name": "Staffing Agencies",
   "icon": "Briefcase",
   "sort": 372,
   "summary": "Staffing and employment agencies in Katy that fill temporary and permanent jobs.",
   "faqs": [
    {
     "q": "Do I pay a staffing agency to find me a job?",
     "a": "Usually not. Most staffing agencies are paid by the employer. Be careful if someone asks you for money before you start work."
    }
   ]
  },
  {
   "section": "directory",
   "slug": "party-rentals",
   "name": "Party Rentals",
   "icon": "PartyPopper",
   "sort": 162,
   "summary": "Bounce houses, tents and party equipment for rent in Katy.",
   "faqs": []
  },
  {
   "section": "restaurants",
   "slug": "latin",
   "name": "Latin American",
   "icon": "CookingPot",
   "sort": 475,
   "summary": "Venezuelan, Colombian, Cuban, Brazilian and other Latin American restaurants in Katy.",
   "faqs": []
  },
  {
   "section": "shopping",
   "slug": "thrift-stores",
   "name": "Thrift & Antique Stores",
   "icon": "Tag",
   "sort": 860,
   "summary": "Thrift shops, resale stores, pawn shops and antique stores in Katy.",
   "faqs": []
  }
 ],
 "catfaqs": {
  "/directory/plumbers/": [
   {
    "q": "How do I check a plumber’s license in Texas?",
    "a": "Use the license search of the Texas State Board of Plumbing Examiners. Look up the name or license number before the work starts."
   },
   {
    "q": "What should I do first when a pipe bursts?",
    "a": "Close the main water valve, turn off the water heater, and take photos for your insurance company. Then call a plumber."
   }
  ],
  "/directory/electricians/": [
   {
    "q": "How do I check an electrician’s license in Texas?",
    "a": "Use the free license search of the Texas Department of Licensing and Regulation. Both the contractor and the electrician need a license."
   }
  ],
  "/directory/hvac/": [
   {
    "q": "Do air conditioning companies need a license in Texas?",
    "a": "Yes. The Texas Department of Licensing and Regulation licenses air conditioning and refrigeration contractors. The license number should be on the truck, the ad and the invoice."
   },
   {
    "q": "When should I service my AC in Katy?",
    "a": "Early spring is a good time, before the first long hot spell. Companies are busiest from May to September."
   }
  ],
  "/directory/roofers/": [
   {
    "q": "Do roofers need a license in Texas?",
    "a": "No. Texas has no state license for roofers, so ask for proof of insurance, local addresses of finished roofs and a written contract."
   },
   {
    "q": "What should I do after a hail storm?",
    "a": "Take photos, cover leaks, and call your insurance company before you sign with a roofer. In Texas it is illegal for a roofer to offer to pay your deductible."
   }
  ],
  "/directory/movers/": [
   {
    "q": "How do I check a moving company in Texas?",
    "a": "For a move inside Texas, the company must be registered with the Texas Department of Motor Vehicles. Use the state’s “Truck Stop” search to check its registration and complaints."
   }
  ]
 },
 "pages": [
  {
   "path": "/weather/hourly/",
   "h1": "Hourly Weather in Katy, Texas",
   "seo_title": "Katy, TX Hourly Weather: Next 3 Days Hour by Hour",
   "meta_description": "Hourly weather for Katy, Texas for the next three days: temperature, chance of rain and wind for every hour, from the National Weather Service.",
   "template": "weather",
   "config": {
    "view": "hourly"
   },
   "intro": "Temperature, rain and wind for each of the next 72 hours.",
   "body": "<h2>How to read the rain column</h2><p>A 40% chance means that rain is expected at any one place in Katy in 4 of 10 cases like this one. It does not say how hard it will rain. In summer, storms often build in the afternoon and miss some streets completely, so check the <a href=\"/weather/radar/\">rain radar</a> before you leave.</p>",
   "faqs": [],
   "sources": [
    {
     "title": "National Weather Service, Houston/Galveston",
     "url": "https://www.weather.gov/hgx/"
    }
   ]
  },
  {
   "path": "/weather/10-day/",
   "h1": "10-Day Weather Forecast for Katy, Texas",
   "seo_title": "Katy, TX 10-Day Weather Forecast: Highs, Lows & Rain",
   "meta_description": "The 10-day weather forecast for Katy, Texas, with highs, lows and rain for each day. Days 1 to 7 come from the National Weather Service.",
   "template": "weather",
   "config": {
    "view": "10-day"
   },
   "intro": "Highs, lows and rain for the next ten days.",
   "body": "<h2>How far ahead can you trust it?</h2><p>The first five days are usually a good guide. After day seven, treat the numbers as a hint about warmer, cooler, wetter or drier, and check again closer to the date. Nobody can tell you today if it will rain on one exact afternoon two weeks from now.</p>",
   "faqs": [
    {
     "q": "Is there a 15-day or 30-day forecast for Katy?",
     "a": "Some sites show one, but day-by-day forecasts that far ahead are not reliable. For the month ahead, use the National Weather Service outlook, which only says if it is likely to be warmer or wetter than normal."
    }
   ],
   "sources": [
    {
     "title": "National Weather Service, Houston/Galveston",
     "url": "https://www.weather.gov/hgx/"
    },
    {
     "title": "MET Norway, Locationforecast (CC BY 4.0)",
     "url": "https://api.met.no/weatherapi/locationforecast/2.0/documentation"
    }
   ]
  },
  {
   "path": "/weather/radar/",
   "h1": "Katy, Texas Weather Radar",
   "seo_title": "Katy, TX Weather Radar: Live Rain & Storm Map",
   "meta_description": "Live weather radar for Katy, Texas from the Houston KHGX station. See where rain and storms are now and which way they are moving.",
   "template": "weather",
   "config": {
    "view": "radar"
   },
   "intro": "See rain and storms near Katy now and which way they are moving.",
   "body": "<h2>What the colors mean</h2><ul><li>Green is light rain.</li><li>Yellow and orange are steady to heavy rain.</li><li>Red is very heavy rain, often with lightning or hail.</li></ul><h2>Watch or warning?</h2><p>A watch means that a storm or tornado is possible. A warning means that it is happening or about to happen, so take shelter now. For a tornado, go to a small inside room on the lowest floor, away from windows.</p>",
   "faqs": [
    {
     "q": "Where is the radar that covers Katy?",
     "a": "The National Weather Service radar for the Houston area is KHGX, southeast of Houston. It covers all of Katy."
    },
    {
     "q": "Does Katy, Texas get tornadoes?",
     "a": "Yes, sometimes. Most in the Houston area are short and weak, but strong ones happen. Turn on emergency alerts on your phone."
    }
   ],
   "sources": [
    {
     "title": "National Weather Service, Houston/Galveston",
     "url": "https://www.weather.gov/hgx/"
    }
   ]
  },
  {
   "path": "/weather/clima/",
   "h1": "Clima en Katy, Texas",
   "seo_title": "Clima en Katy, Texas: Hoy, por Hora y 10 Días",
   "meta_description": "El clima en Katy, Texas hoy: temperatura en grados centígrados y Fahrenheit, lluvia por hora, radar y pronóstico de 10 días.",
   "template": "weather",
   "config": {
    "view": "es"
   },
   "intro": "El tiempo de hoy, por hora y para los próximos 10 días, en centígrados y Fahrenheit.",
   "body": "<h2>El clima de Katy durante el año</h2><p>El verano es caluroso y húmedo, con tardes de más de 33°C y tormentas frecuentes. El invierno es suave y casi nunca nieva. La temporada de huracanes va del 1 de junio al 30 de noviembre.</p><h2>Seguridad</h2><p>Nunca maneje por una calle inundada. En una emergencia, llame al 911.</p>",
   "faqs": [
    {
     "q": "¿Cuándo es la temporada de huracanes en Katy?",
     "a": "Del 1 de junio al 30 de noviembre."
    },
    {
     "q": "¿Nieva en Katy, Texas?",
     "a": "Casi nunca. En enero de 2025 una tormenta dejó nieve en el área de Houston."
    }
   ],
   "sources": [
    {
     "title": "National Weather Service, Houston/Galveston",
     "url": "https://www.weather.gov/hgx/"
    },
    {
     "title": "MET Norway, Locationforecast (CC BY 4.0)",
     "url": "https://api.met.no/weatherapi/locationforecast/2.0/documentation"
    }
   ]
  },
  {
   "path": "/weather/77449/",
   "h1": "Weather in 77449, Katy, Texas",
   "seo_title": "77449 Weather: Katy, TX Today, Hourly & 10 Days",
   "meta_description": "Weather for ZIP code 77449 in Katy, Texas: temperature now, hourly rain chance and the 10-day forecast for north Katy.",
   "template": "weather",
   "config": {
    "lat": 29.8366,
    "lng": -95.735,
    "place": "77449"
   },
   "intro": "The forecast for north Katy, along Fry Road, Clay Road and FM 529.",
   "body": "<h2>About 77449</h2><p>This ZIP code is in Harris County, north of Interstate 10. Street flooding is the usual problem in heavy rain, mostly at low spots and underpasses. See the <a href=\"/zip-codes/77449/\">77449 map and facts</a>.</p>",
   "faqs": [],
   "sources": [
    {
     "title": "National Weather Service, Houston/Galveston",
     "url": "https://www.weather.gov/hgx/"
    },
    {
     "title": "MET Norway, Locationforecast (CC BY 4.0)",
     "url": "https://api.met.no/weatherapi/locationforecast/2.0/documentation"
    }
   ]
  },
  {
   "path": "/weather/77450/",
   "h1": "Weather in 77450, Katy, Texas",
   "seo_title": "77450 Weather: Katy, TX Today, Hourly & 10 Days",
   "meta_description": "Weather for ZIP code 77450 in Katy, Texas: temperature now, hourly rain chance and the 10-day forecast for southeast Katy.",
   "template": "weather",
   "config": {
    "lat": 29.753,
    "lng": -95.741,
    "place": "77450"
   },
   "intro": "The forecast for southeast Katy, along Mason Road and Fry Road.",
   "body": "<h2>About 77450</h2><p>This ZIP code sits next to the Barker Reservoir. In very heavy rain, roads through George Bush Park and near the reservoir can close. See the <a href=\"/zip-codes/77450/\">77450 map and facts</a>.</p>",
   "faqs": [],
   "sources": [
    {
     "title": "National Weather Service, Houston/Galveston",
     "url": "https://www.weather.gov/hgx/"
    },
    {
     "title": "MET Norway, Locationforecast (CC BY 4.0)",
     "url": "https://api.met.no/weatherapi/locationforecast/2.0/documentation"
    }
   ]
  },
  {
   "path": "/weather/77493/",
   "h1": "Weather in 77493, Katy, Texas",
   "seo_title": "77493 Weather: Katy, TX Today, Hourly & 10 Days",
   "meta_description": "Weather for ZIP code 77493 in Katy, Texas: temperature now, hourly rain chance and the 10-day forecast for Old Katy and the northwest side.",
   "template": "weather",
   "config": {
    "lat": 29.864,
    "lng": -95.829,
    "place": "77493"
   },
   "intro": "The forecast for Old Katy and the northwest side.",
   "body": "<h2>About 77493</h2><p>This ZIP code takes in Old Katy and the open land to the north, where fog can be thicker on winter mornings and wind is stronger. See the <a href=\"/zip-codes/77493/\">77493 map and facts</a>.</p>",
   "faqs": [],
   "sources": [
    {
     "title": "National Weather Service, Houston/Galveston",
     "url": "https://www.weather.gov/hgx/"
    },
    {
     "title": "MET Norway, Locationforecast (CC BY 4.0)",
     "url": "https://api.met.no/weatherapi/locationforecast/2.0/documentation"
    }
   ]
  },
  {
   "path": "/weather/77494/",
   "h1": "Weather in 77494, Katy, Texas",
   "seo_title": "77494 Weather: Katy, TX Today, Hourly & 10 Days",
   "meta_description": "Weather for ZIP code 77494 in Katy, Texas: temperature now, hourly rain chance and the 10-day forecast for southwest Katy.",
   "template": "weather",
   "config": {
    "lat": 29.746,
    "lng": -95.83,
    "place": "77494"
   },
   "intro": "The forecast for southwest Katy, from Katy Mills to the Westpark Tollway.",
   "body": "<h2>About 77494</h2><p>This ZIP code is mostly in Fort Bend County and takes in much of Cinco Ranch. Check the forecast here before a day at Typhoon Texas or Katy Mills. See the <a href=\"/zip-codes/77494/\">77494 map and facts</a>.</p>",
   "faqs": [],
   "sources": [
    {
     "title": "National Weather Service, Houston/Galveston",
     "url": "https://www.weather.gov/hgx/"
    },
    {
     "title": "MET Norway, Locationforecast (CC BY 4.0)",
     "url": "https://api.met.no/weatherapi/locationforecast/2.0/documentation"
    }
   ]
  },
  {
   "path": "/things-to-do/merrell-center/",
   "h1": "Leonard E. Merrell Center",
   "seo_title": "Merrell Center, Katy TX: Address, Parking & Bag Rules",
   "meta_description": "Going to the Merrell Center in Katy, Texas? Find the address, seating, parking, the clear bag rule and where to see upcoming events.",
   "template": "attraction",
   "config": {
    "attraction": "merrell-center"
   },
   "intro": "Katy ISD’s arena for graduations, high school basketball and volleyball, family shows and community events.",
   "body": "<h2>Before you go</h2><ul><li>Address: 6301 South Stadium Lane, Katy, TX 77494</li><li>Phone: (281) 396-2562</li><li>Parking is on site. Some events charge for it, so read your ticket.</li><li>The <a href=\"https://www.merrellcenter.org/\">official site</a> has the event calendar.</li></ul><h2>Clear bag rule</h2><p>Katy ISD limits bags at the arena. Bring a clear plastic, vinyl or PVC bag, a one-gallon clear zip bag, or a small hand-size clutch. Medical items are allowed after a check. Leave other bags in the car.</p><h2>How big is it?</h2><p>The building covers 145,000 square feet and opened in 2005. It seats about 5,800 for sports and more when the floor is used for seats, as at a graduation.</p><h2>Next door</h2><p>The L. D. Robinson Pavilion is beside the arena. <a href=\"/shopping/katy-mills/\">Katy Mills</a> is a short drive away for food before or after an event.</p>",
   "faqs": [
    {
     "q": "Who owns the Merrell Center?",
     "a": "Katy ISD owns it. It is named after Leonard E. Merrell, a former superintendent of the district."
    },
    {
     "q": "Can I bring a purse to the Merrell Center?",
     "a": "Only a small clutch about the size of your hand, or a clear bag."
    }
   ],
   "sources": [
    {
     "title": "Katy ISD, Leonard E. Merrell Center",
     "url": "https://www.katyisd.org/Page/8641"
    },
    {
     "title": "Katy ISD, Clear Bag Regulation",
     "url": "https://www.katyisd.org/cms/lib/TX50010808/Centricity/domain/83/documents/Clear_Bag_Regulation.pdf"
    },
    {
     "title": "Wikipedia, Merrell Center",
     "url": "https://en.wikipedia.org/wiki/Merrell_Center"
    }
   ]
  },
  {
   "path": "/things-to-do/legacy-stadium/",
   "h1": "Legacy Stadium in Katy, Texas",
   "seo_title": "Legacy Stadium, Katy TX: Address, Seats & Bag Rules",
   "meta_description": "Legacy Stadium in Katy, Texas: address, map, seating, clear bag rule and what to know before a Katy ISD football game or graduation.",
   "template": "attraction",
   "config": {
    "attraction": "legacy-stadium"
   },
   "intro": "A 12,000-seat Katy ISD stadium for football, soccer, band contests and graduations.",
   "body": "<h2>Legacy Stadium</h2><ul><li>Address: 1830 Katyland Drive, Katy, TX 77493</li><li>Seats: 12,000</li><li>Opened: August 2017, at a cost of more than $70 million</li></ul><h2>Rhodes Stadium</h2><ul><li>Address: 1733 Katyland Drive, Katy, TX 77493</li><li>Seats: 9,768</li></ul><p>The two stadiums are side by side. Your ticket names the stadium, so read it before you park.</p><h2>Game day rules</h2><ul><li>Gates open one hour before the game.</li><li>Bring a clear bag, a one-gallon clear zip bag or a clutch the size of your hand. Other bags are turned away.</li><li>Outside food and drinks are not allowed.</li><li>If you leave, you cannot come back in on the same ticket. There are no refunds.</li><li>For lightning at Legacy, go to the concourse or your car. At Rhodes, go to your car or the field house.</li></ul><p>For teams, tickets and the schedule, see <a href=\"/things-to-do/katy-football/\">Katy high school football</a>.</p>",
   "faqs": [
    {
     "q": "Is Legacy Stadium the same as Rhodes Stadium?",
     "a": "No. They are two stadiums next to each other. Rhodes is the older one and Legacy opened in 2017."
    }
   ],
   "sources": [
    {
     "title": "Katy ISD, Stadium Guidelines",
     "url": "https://resources.finalsite.net/images/v1745887028/katyisdorg/zjez84dv0iuy48b3ovnl/stadium_guidelines.pdf"
    },
    {
     "title": "Katy News, Legacy Stadium opening",
     "url": "https://thekatynews.com/2017/08/18/katy-isd-opens-its-new-legacy-stadium/"
    }
   ]
  },
  {
   "path": "/things-to-do/katy-football/",
   "h1": "Katy High School Football",
   "seo_title": "Katy, TX High School Football: Teams, Stadiums & Tickets",
   "meta_description": "Katy, Texas high school football: the ten Katy ISD teams, where they play, the schedule, tickets and the bag rules at Legacy and Rhodes stadiums.",
   "template": "article",
   "config": {},
   "intro": "Ten Katy ISD high schools play at two stadiums that stand side by side.",
   "body": "<h2>The teams</h2><ul><li>Katy High School Tigers</li><li>Cinco Ranch, Freeman, Jordan, Mayde Creek and Morton Ranch</li><li>Paetow, Seven Lakes, Taylor and Tompkins</li></ul><h2>When is the season?</h2><p>Regular season games run from late August to early November, mostly on Thursday, Friday and Saturday. Playoffs can go on into December. The <a href=\"https://resources.finalsite.net/images/v1781016757/katyisdorg/a55zgsldjafio8xlns9m/2026KatyISDFootballSchedule.pdf\">2026 district schedule</a> lists every game. The 2027 schedule comes out in the spring or summer.</p><h2><a href=\"/things-to-do/legacy-stadium/\">Legacy Stadium</a></h2><ul><li>Address: 1830 Katyland Drive, Katy, TX 77493</li><li>Seats: 12,000</li><li>Opened: August 2017, at a cost of more than $70 million</li></ul><h2>Rhodes Stadium</h2><ul><li>Address: 1733 Katyland Drive, Katy, TX 77493</li><li>Seats: 9,768</li></ul><p>The two stadiums are side by side. Your ticket names the stadium, so read it before you park.</p><h2>Tickets</h2><p>Buy tickets through the Katy ISD athletics pages.</p><h2>Game day rules</h2><ul><li>Gates open one hour before the game.</li><li>Bring a clear bag, a one-gallon clear zip bag or a clutch the size of your hand. Other bags are turned away.</li><li>Outside food and drinks are not allowed.</li><li>If you leave, you cannot come back in on the same ticket. There are no refunds.</li><li>For lightning at Legacy, go to the concourse or your car. At Rhodes, go to your car or the field house.</li></ul>",
   "faqs": [
    {
     "q": "Where does Katy High School play football?",
     "a": "At Legacy Stadium or Rhodes Stadium. Both are on Katyland Drive in Katy, Texas 77493."
    },
    {
     "q": "What day are high school football games in Katy?",
     "a": "Most are on Thursday, Friday or Saturday, and many start at 6:30 or 7 p.m."
    }
   ],
   "sources": [
    {
     "title": "Katy ISD, 2026 football schedule",
     "url": "https://resources.finalsite.net/images/v1781016757/katyisdorg/a55zgsldjafio8xlns9m/2026KatyISDFootballSchedule.pdf"
    },
    {
     "title": "Katy ISD, Stadium Guidelines",
     "url": "https://resources.finalsite.net/images/v1745887028/katyisdorg/zjez84dv0iuy48b3ovnl/stadium_guidelines.pdf"
    },
    {
     "title": "Katy News, Legacy Stadium opening",
     "url": "https://thekatynews.com/2017/08/18/katy-isd-opens-its-new-legacy-stadium/"
    }
   ]
  },
  {
   "path": "/things-to-do/golf/",
   "h1": "Golf in Katy, Texas",
   "seo_title": "Golf in Katy, TX: Courses & Indoor Simulators",
   "meta_description": "Golf courses and indoor golf in Katy, Texas on a map, with addresses, phone numbers and websites to book a tee time.",
   "template": "things-list",
   "config": {
    "kind": "golf"
   },
   "intro": "Golf courses and indoor golf in and around Katy. Some clubs are for members only, so call first.",
   "body": null,
   "faqs": [],
   "sources": []
  },
  {
   "path": "/events/katy-rodeo/",
   "h1": "Katy Rodeo and Livestock Show",
   "seo_title": "Katy Rodeo 2027: Dates, Place & Livestock Show",
   "meta_description": "The Katy ISD FFA Livestock Show and Rodeo runs February 11 to 13, 2027 in Katy, Texas. See the place, dates and what happens.",
   "template": "article",
   "config": {},
   "intro": "The next Katy rodeo is February 11 to 13, 2027.",
   "body": "<h2>When and where</h2><ul><li>Rodeo: Thursday, February 11 to Saturday, February 13, 2027</li><li>Place: W. E. “Billy” Morgan Rodeo Arena at the Gerald D. Young Agricultural Sciences Center, 5825 Katy Hockley Cut Off Road, Katy, TX 77493</li></ul><h2>What happens</h2><p>The 2027 event is the 84th. Katy ISD students in FFA show the animals that they raised, and the rodeo has three performances. In past years there was also a parade through Old Katy on the Saturday morning.</p><h2>Tickets</h2><p>Buy from the rodeo association or at the gate, and check the time on your ticket. The clear bag rule for Katy ISD events also covers the rodeo.</p>",
   "faqs": [
    {
     "q": "When is the Katy rodeo in 2027?",
     "a": "February 11, 12 and 13, 2027."
    },
    {
     "q": "Is the Katy rodeo the same as RodeoHouston?",
     "a": "No. The Katy rodeo is a smaller event in February. RodeoHouston is in Houston in March."
    }
   ],
   "sources": [
    {
     "title": "CPRA, 2027 rodeo schedule",
     "url": "https://cprarodeo.com/schedule/"
    },
    {
     "title": "Katy ISD, Clear Bag Regulation",
     "url": "https://www.katyisd.org/cms/lib/TX50010808/Centricity/domain/83/documents/Clear_Bag_Regulation.pdf"
    },
    {
     "title": "Katy Times, rodeo parade 2025",
     "url": "https://katytimes.com/stories/katy-rodeo-katy-isd-ffa-livestock-show-return-feb-13-15annual-parade-set-for-saturday-feb,99475"
    }
   ]
  }
 ],
 "upd": [
  {
   "path": "/shopping/katy-mills/",
   "old": "Plan a visit",
   "body": "<h2>Katy Mills hours</h2><table><thead><tr><th>Day</th><th>Regular hours</th></tr></thead><tbody><tr><td>Monday to Thursday</td><td>10 a.m. to 8 p.m.</td></tr><tr><td>Friday and Saturday</td><td>10 a.m. to 9 p.m.</td></tr><tr><td>Sunday</td><td>11 a.m. to 7 p.m.</td></tr></tbody></table><p>Holiday hours are different, and the theater and some restaurants stay open later. Check <a href=\"https://www.simon.com/mall/katy-mills/hours\">today’s hours</a>.</p>\n<h2>Address and phone</h2><ul><li>5000 Katy Mills Circle, Katy, TX 77494, off Interstate 10 at Pin Oak Road</li><li>Shopping line: (281) 644-5000. Mall office: (281) 644-5015</li><li>Electric car chargers (Electrify America) are in parking lot 3A.</li></ul>\n<h2>Stores at Katy Mills and the entry to use</h2><p>Katy Mills is an indoor outlet mall with more than 175 stores. Park near the right entry and you will walk a lot less.</p>\n<h3>Big stores</h3><ul><li>Bass Pro Shops Outdoor World: entry 4</li><li>Burlington: entry 5</li><li>H&amp;M: entry 6</li><li>Marshalls: entry 3</li><li>Old Navy Outlet: entry 6</li><li>Primark: entry 6</li><li>Ross Dress for Less: entry 1</li><li>Books-A-Million: entry 2</li></ul>\n<h3>Outlet brands</h3><ul><li>Entry 1: Crocs, HEYDUDE, PUMA, Rack Room Shoes</li><li>Entry 2: Nike Factory Store, Michael Kors, Under Armour, Victoria’s Secret, Banana Republic Factory, J.Crew Factory, Bath &amp; Body Works</li><li>Entry 3: Coach, Kate Spade New York, Tommy Hilfiger, Polo Ralph Lauren, Calvin Klein, Cole Haan, Sephora, GUESS</li><li>Entry 4: Lucky Brand, Clarks, Samsonite</li><li>Entry 6: adidas, Skechers, Gap, Reebok, Carter’s, True Religion</li><li>Entry 7: Levi’s, Vans, Foot Locker, American Eagle, Hot Topic, Oakley Vault, Zumiez</li></ul>\n<h3>Food</h3><ul><li>The Cheesecake Factory and Rainforest Cafe: entry 3</li><li>Food court: entry 2</li><li>Wetzel’s Pretzels and Marble Slab Creamery: entries 5 and 7</li></ul>\n<h2>Things to do at the mall</h2><ul><li>AMC Katy Mills 20, with IMAX and Dolby Cinema: entry 1. See all <a href=\"/things-to-do/movie-theaters/\">movie theaters in Katy</a>.</li><li>Tilt Studio arcade: entry 1 or 8</li><li>Slick City Action Park: entry 7 or 8</li><li>Dig World, where children drive real diggers: entry 4</li><li>A free play area for small children: entry 1 or 8</li><li><a href=\"/things-to-do/typhoon-texas/\">Typhoon Texas</a> water park is next door in the warm months.</li></ul><p>This list comes from the mall’s own directory, read on December 25, 2026. Stores change, so check the official list before a long drive.</p>",
   "seo": "Katy Mills Mall: Hours, Store List & Entry Guide",
   "meta": "Katy Mills mall in Katy, Texas: today’s regular hours, the store list with the best entry for each, food, movies and things to do for kids.",
   "faqs": [
    {
     "q": "What time does Katy Mills close?",
     "a": "At 8 p.m. from Monday to Thursday, 9 p.m. on Friday and Saturday, and 7 p.m. on Sunday. Holiday hours are different."
    },
    {
     "q": "Is Katy Mills an outlet mall?",
     "a": "Yes. It is an indoor outlet mall with more than 175 stores, owned by Simon."
    },
    {
     "q": "Where should I park for the movies at Katy Mills?",
     "a": "Near entry 1. AMC Katy Mills 20 is by that door."
    }
   ],
   "src": [
    {
     "title": "Simon, Katy Mills hours",
     "url": "https://www.simon.com/mall/katy-mills/hours"
    },
    {
     "title": "Simon, Katy Mills store directory",
     "url": "https://www.simon.com/mall/katy-mills/stores/print"
    }
   ]
  },
  {
   "path": "/things-to-do/typhoon-texas/",
   "old": "When is Typhoon Texas open?",
   "body": "<h2>Typhoon Texas season and hours</h2><p>The park is closed for the winter. The opening day for 2027 has not been announced. In 2026 it opened on weekends in April, ran every day in the summer, and closed on September 20.</p><p>It usually opens at 11 a.m. and closes between 5 and 10 p.m., depending on the day. The <a href=\"https://www.typhoontexas.com/houston\">official calendar</a> has each date.</p>\n<h2>Ticket prices</h2><p>These were the 2026 prices. The park has not published every 2027 price yet.</p><table><thead><tr><th>Ticket</th><th>2026 price</th></tr></thead><tbody><tr><td>General admission, online</td><td>$54.99</td></tr><tr><td>General admission, at the gate</td><td>$59.99</td></tr><tr><td>Under 48 inches tall, at the gate</td><td>$39.99</td></tr><tr><td>Military and age 65 or older, at the gate</td><td>$39.99</td></tr><tr><td>Age 2 and under, with a paying adult</td><td>Free</td></tr></tbody></table><p>Parking is free. Season passes for 2027 are already on sale on the official site.</p>\n<h2>What to bring and what to leave at home</h2><ul><li>Outside food and drinks are not allowed. A small lunch-size cooler is fine for ice and sealed water bottles only.</li><li>Lockers cost $14 to $20 a day in 2026.</li><li>Life jackets are free. Children under 48 inches and weak swimmers should wear one.</li><li>Outside tubes are not allowed. Shoes and denim are not allowed on slides.</li><li>Children in diapers need swim diapers.</li></ul>\n<h2>Rides</h2><p>The park covers 25 acres, with raft rides, body slides, a wave pool, a lazy river and the Typhoon Jr. area for young children. Each slide has its own height and weight limit, posted at the entrance.</p>\n<h2>If it rains</h2><p>The park stays open in rain, but slides and pools close for lightning. If a closure lasts more than an hour, ask for a Rainy Day ticket before you leave. Weather closures do not get refunds.</p>\n<h2>Also nearby</h2><p><a href=\"/shopping/katy-mills/\">Katy Mills</a> is next door. For free water play, see <a href=\"/things-to-do/splash-pads/\">splash pads and pools in Katy</a>.</p>",
   "seo": "Typhoon Texas Katy: Tickets, Hours & 2027 Season",
   "meta": "Typhoon Texas water park in Katy: season dates, 2026 ticket prices, free parking, cooler and bag rules, rain policy and what to bring.",
   "faqs": [
    {
     "q": "Is parking free at Typhoon Texas in Katy?",
     "a": "Yes. The park’s own FAQ says that parking is free."
    },
    {
     "q": "Can you bring food into Typhoon Texas?",
     "a": "No. You may bring a small cooler with ice and sealed water bottles only."
    }
   ],
   "src": [
    {
     "title": "Typhoon Texas Houston, FAQ",
     "url": "https://typhoontexas.com/houston/faq/"
    },
    {
     "title": "Houston Chronicle, 2026 water park openings",
     "url": "https://www.houstonchronicle.com/news/houston-texas/trending/article/houston-area-water-parks-2026-22191225.php"
    }
   ]
  },
  {
   "path": "/things-to-do/movie-theaters/",
   "old": null,
   "body": "<h2>AMC Katy Mills 20</h2><p>5000 Katy Mills Circle, inside Katy Mills at entry 1. It has 20 screens, including IMAX with Laser, which opened in October 2025, and Dolby Cinema. <a href=\"https://www.amctheatres.com/movie-theatres/houston/amc-katy-mills-20\">AMC showtimes</a>.</p>\n<h2>Cinemark Katy and XD</h2><p>1030 West Grand Parkway North, Katy, TX 77449. Phone (281) 371-6008. This is the theater people still call Cinemark 19. XD is its extra-large screen. <a href=\"https://www.cinemark.com/theatres/tx-katy/cinemark-katy-and-xd\">Cinemark showtimes</a>.</p>\n<h2>Alamo Drafthouse Cinema Katy</h2><p>2707 Commercial Center Boulevard, at LaCenterra in Cinco Ranch. Food and drinks come to your seat. The theater is strict about talking and phones, so read its age rules before you bring children. <a href=\"https://drafthouse.com/houston\">Alamo showtimes</a>.</p>\n<h2>Xscape Theatres</h2><p>26616 FM 1093, on the Fulshear side of Katy. <a href=\"https://www.xscapetheatres.com/\">Xscape showtimes</a>.</p>\n<h2>Which one should you pick?</h2><ul><li>Biggest screens: AMC for IMAX and Dolby, Cinemark for XD.</li><li>Dinner with the movie: Alamo Drafthouse.</li><li>Shopping the same day: AMC, because it is inside the mall.</li></ul>",
   "seo": "Movie Theaters in Katy, TX: Cinemark, AMC & Alamo",
   "meta": "Movie theaters in Katy, Texas: Cinemark Katy and XD, AMC Katy Mills 20 with IMAX, Alamo Drafthouse and Xscape. Addresses, map and showtimes.",
   "faqs": [
    {
     "q": "Which movie theater in Katy has IMAX?",
     "a": "AMC Katy Mills 20. Its IMAX with Laser screen opened in October 2025."
    },
    {
     "q": "Is Cinemark 19 in Katy still open?",
     "a": "Yes. It is now called Cinemark Katy and XD, at 1030 West Grand Parkway North."
    }
   ],
   "src": [
    {
     "title": "AMC, theaters in Katy",
     "url": "https://www.amctheatres.com/movie-theatres/states/texas/katy"
    },
    {
     "title": "KPRC, IMAX at AMC Katy Mills",
     "url": "https://www.click2houston.com/news/local/2025/10/10/amc-katy-mills-opens-imax-with-laser-bringing-brighter-bigger-movie-nights-to-katy/"
    }
   ]
  }
 ],
 "att": [
  {
   "slug": "merrell-center",
   "name": "Leonard E. Merrell Center",
   "kinds": [
    "venues",
    "indoor"
   ],
   "summary": "Katy ISD’s arena for graduations, basketball, volleyball, family shows and big community events.",
   "address": "6301 South Stadium Lane",
   "zip": "77494",
   "phone": "(281) 396-2562",
   "web": "http://www.merrellcenter.org/",
   "lat": 29.779837,
   "lng": -95.832649,
   "indoor": true,
   "kid": false
  },
  {
   "slug": "legacy-stadium",
   "name": "Legacy Stadium",
   "kinds": [
    "venues"
   ],
   "summary": "Katy ISD’s 12,000-seat football stadium, opened in 2017 next to Rhodes Stadium.",
   "address": "1830 Katyland Drive",
   "zip": "77493",
   "phone": "(281) 396-2149",
   "web": "https://www.katyisd.org/Page/4283",
   "lat": 29.79981,
   "lng": -95.805443,
   "indoor": false,
   "kid": false
  },
  {
   "slug": "altitude-trampoline-park",
   "name": "Altitude Trampoline Park",
   "kinds": [
    "family-fun",
    "kids",
    "indoor",
    "birthday-parties"
   ],
   "summary": "An indoor trampoline park off Interstate 10.",
   "address": "24952 Katy Ranch Road",
   "zip": "77494",
   "phone": "(281) 394-9221",
   "web": "https://www.altitudetrampolinepark.com/locations/texas/katy/24952-katy-ranch-road/",
   "lat": 29.782581,
   "lng": -95.79644,
   "indoor": true,
   "kid": true
  },
  {
   "slug": "armadillo-escape-room-adventures",
   "name": "Armadillo Escape Room Adventures",
   "kinds": [
    "escape-rooms",
    "indoor",
    "date-night"
   ],
   "summary": "An escape room on Katy Fort Bend Road.",
   "address": "2125 Katy Fort Bend Road Suite 102",
   "zip": "77493",
   "phone": "(832) 592-7645",
   "web": null,
   "lat": 29.802589,
   "lng": -95.802505,
   "indoor": true,
   "kid": false
  },
  {
   "slug": "game-over-escape-rooms",
   "name": "Game Over Escape Rooms",
   "kinds": [
    "escape-rooms",
    "indoor",
    "date-night"
   ],
   "summary": "An escape room on the Katy Freeway.",
   "address": "25705 Katy Freeway Suite 140",
   "zip": "77494",
   "phone": "(281) 505-1055",
   "web": "https://katy.escapegameover.us/",
   "lat": 29.77598,
   "lng": -95.822128,
   "indoor": true,
   "kid": false
  },
  {
   "slug": "mason-road-skate-center",
   "name": "Mason Road Skate Center",
   "kinds": [
    "skating",
    "kids",
    "indoor",
    "birthday-parties"
   ],
   "summary": "An indoor roller skating rink on Applewhite Drive, off Mason Road.",
   "address": "525 Applewhite Drive",
   "zip": "77450",
   "phone": "(281) 392-9555",
   "web": "http://www.masonroadskatecenter.com/",
   "lat": 29.775551,
   "lng": -95.754143,
   "indoor": true,
   "kid": true
  },
  {
   "slug": "katy-miniature-golf",
   "name": "Katy Miniature Golf & Batting Cages",
   "kinds": [
    "mini-golf",
    "family-fun",
    "kids",
    "birthday-parties"
   ],
   "summary": "Mini golf, batting cages and go karts at one address on South Mason Road.",
   "address": "2482 South Mason Road",
   "zip": "77450",
   "phone": "(281) 574-3045",
   "web": "http://www.katyminiaturegolf.com/",
   "lat": 29.746859,
   "lng": -95.752785,
   "indoor": false,
   "kid": true
  },
  {
   "slug": "monster-mini-golf",
   "name": "Monster Mini Golf",
   "kinds": [
    "mini-golf",
    "family-fun",
    "kids",
    "indoor",
    "birthday-parties"
   ],
   "summary": "Indoor mini golf on North Fry Road.",
   "address": "1705 North Fry Road Suite 3",
   "zip": "77449",
   "phone": "(346) 594-2051",
   "web": "https://monsterminigolf.com/locations/us/tx/katy",
   "lat": 29.79071,
   "lng": -95.721245,
   "indoor": true,
   "kid": true
  },
  {
   "slug": "katy-bingo",
   "name": "Katy Bingo",
   "kinds": [
    "bingo",
    "indoor"
   ],
   "summary": "A bingo hall on North Fry Road.",
   "address": "2401 North Fry Road",
   "zip": "77449",
   "phone": "(281) 647-2464",
   "web": null,
   "lat": 29.80167,
   "lng": -95.720078,
   "indoor": true,
   "kid": false
  },
  {
   "slug": "slick-willies",
   "name": "Slick Willie’s",
   "kinds": [
    "family-fun",
    "indoor",
    "date-night"
   ],
   "summary": "A pool hall on the Katy Freeway.",
   "address": "20900 Katy Freeway",
   "zip": "77449",
   "phone": "(281) 829-3027",
   "web": "http://www.slickw.com/",
   "lat": 29.786739,
   "lng": -95.733742,
   "indoor": true,
   "kid": false
  },
  {
   "slug": "x-golf-katy",
   "name": "X-Golf Katy",
   "kinds": [
    "golf",
    "indoor",
    "date-night"
   ],
   "summary": "Indoor golf simulators on West Grand Parkway North.",
   "address": "3329 West Grand Parkway North",
   "zip": "77449",
   "phone": "(832) 302-4889",
   "web": "http://www.playxgolf.com/locations/katy",
   "lat": 29.822199,
   "lng": -95.768478,
   "indoor": true,
   "kid": false
  },
  {
   "slug": "slick-city-action-park",
   "name": "Slick City Action Park",
   "kinds": [
    "family-fun",
    "kids",
    "indoor",
    "birthday-parties"
   ],
   "summary": "An indoor slide and activity park inside Katy Mills, by entries 7 and 8.",
   "address": "5000 Katy Mills Circle",
   "zip": "77494",
   "phone": null,
   "web": null,
   "lat": 29.772453,
   "lng": -95.809692,
   "indoor": true,
   "kid": true
  }
 ],
 "fill": [
  {
   "slug": "main-event",
   "address": "24401 Katy Freeway",
   "zip": "77494",
   "phone": "(281) 394-4800",
   "web": "https://www.mainevent.com/"
  },
  {
   "slug": "andretti",
   "address": "1230 Grand West Boulevard",
   "zip": "77449",
   "phone": "(832) 974-2201",
   "web": "http://www.andrettikarting.com/katy"
  },
  {
   "slug": "exit-4-escape-rooms",
   "address": "1227 Grand West Boulevard Suite B204",
   "zip": "77449",
   "phone": "(346) 681-3444",
   "web": "https://exit4escape.com/katy-tx/"
  },
  {
   "slug": "amc-katy-mills-20",
   "address": "5000 Katy Mills Circle",
   "zip": "77494",
   "phone": "(281) 644-4262",
   "web": "http://www.amctheatres.com/movie-theatres/amc-katy-mills-20"
  },
  {
   "slug": "cinemark",
   "address": "1030 West Grand Parkway North",
   "zip": "77449",
   "phone": "(281) 371-6008",
   "web": "http://www.cinemark.com/"
  },
  {
   "slug": "chuck-e-cheese",
   "address": "2002 Gulfmont Drive",
   "zip": "77494",
   "phone": "(281) 644-4949",
   "web": "https://locations.chuckecheese.com/us/tx/katy/2002-gulfmont-dr"
  }
 ]
}$q$::jsonb d;
insert into public.categories (section, slug, name, path, icon, sort, summary, faqs)
  select c->>'section', c->>'slug', c->>'name', '/' || (c->>'section') || '/' || (c->>'slug') || '/', c->>'icon', (c->>'sort')::int, c->>'summary', c->'faqs' from q, jsonb_array_elements(d->'cats') c on conflict (path) do nothing;
update public.categories t set faqs = f.value from q, jsonb_each(d->'catfaqs') f where t.path = f.key and t.faqs = '[]';
insert into public.pages (path, h1, seo_title, meta_description, template, config, intro, body_html, faqs, sources, status, last_verified, published_at)
  select p->>'path', p->>'h1', p->>'seo_title', p->>'meta_description', p->>'template', p->'config', p->>'intro', p->>'body', p->'faqs', p->'sources', 'published', '2026-12-25', now() from q, jsonb_array_elements(d->'pages') p on conflict (path) do nothing;
update public.pages t set body_html = u->>'body', seo_title = u->>'seo', meta_description = u->>'meta', last_verified = '2026-12-25',
  faqs = t.faqs || (u->'faqs'), sources = (u->'src') || t.sources
  from q, jsonb_array_elements(d->'upd') u where t.path = u->>'path' and (case when u->>'old' is null then coalesce(t.body_html, '') = '' else t.body_html like '<h2>' || (u->>'old') || '</h2>%' end);
update public.pages set seo_title = 'Katy, TX Weather: Today, Hourly, Radar & 10 Days', meta_description = 'Katy, Texas weather today: temperature now, rain chance by the hour, live radar, storm alerts and the 10-day forecast.',
  intro = 'Today’s conditions, alerts, live radar and the ten-day forecast for Katy.'
  where path = '/weather/' and seo_title = 'Katy, TX Weather: Today, Hourly & 7-Day Forecast';
insert into public.attractions (slug, name, kinds, summary, address, zip_code, phone, website, latitude, longitude, is_indoor, kid_friendly, status)
  select a->>'slug', a->>'name', array(select jsonb_array_elements_text(a->'kinds')), a->>'summary', a->>'address', a->>'zip', a->>'phone', a->>'web', (a->>'lat')::float8, (a->>'lng')::float8, (a->>'indoor')::bool, (a->>'kid')::bool, 'published'
  from q, jsonb_array_elements(d->'att') a on conflict (slug) do nothing;
update public.attractions t set address = coalesce(t.address, f->>'address'), zip_code = coalesce(t.zip_code, f->>'zip'), phone = coalesce(t.phone, f->>'phone'), website = coalesce(t.website, f->>'web')
  from q, jsonb_array_elements(d->'fill') f where t.slug = f->>'slug';
drop table q;
