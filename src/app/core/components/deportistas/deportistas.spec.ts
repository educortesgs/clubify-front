import { ComponentFixture, TestBed } from '@angular/core/testing';

import { Deportistas } from './deportistas';

describe('Deportistas', () => {
  let component: Deportistas;
  let fixture: ComponentFixture<Deportistas>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Deportistas],
    }).compileComponents();

    fixture = TestBed.createComponent(Deportistas);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
