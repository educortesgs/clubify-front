import { ComponentFixture, TestBed } from '@angular/core/testing';

import { FiltrosBottomSheet } from './filtros-bottom-sheet';

describe('FiltrosBottomSheet', () => {
  let component: FiltrosBottomSheet;
  let fixture: ComponentFixture<FiltrosBottomSheet>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [FiltrosBottomSheet],
    }).compileComponents();

    fixture = TestBed.createComponent(FiltrosBottomSheet);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
