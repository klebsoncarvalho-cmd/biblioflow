rules_version = '2';

service cloud.firestore {
  match /databases/{database}/documents {
    match /biblioflow/{docId} {
      allow read, write: if docId in ['books', 'copies', 'users', 'loans'];
    }
  }
}
